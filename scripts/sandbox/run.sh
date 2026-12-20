#!/bin/zsh
# sandbox run of the pull-the-plug test: no accounts or keys needed. SonarQube, GitHub, Tirion and the
# model are replaced by the local stand-ins in this folder; the crew, Omega and the checkpoints are real.
# usage: scripts/sandbox/run.sh   (KILLS=3 by default)
set -u
cd "${0:A:h}/../.."
export NK_SANDBOX=${NK_SANDBOX:-$PWD/state/sandbox}
rm -rf $NK_SANDBOX
mkdir -p $NK_SANDBOX/seed/demo $NK_SANDBOX/seed/tests $NK_SANDBOX/sandbox

# a small python project with six calls that turn off certificate checks
for name in weather news; do
  cat > $NK_SANDBOX/seed/demo/$name.py <<PY
def fetch(session, url):
    return session.get(url, verify=False, timeout=5)


def send(session, url, data):
    return session.post(url, json=data, verify=False)


def remove(session, url):
    return session.delete(url, verify=False, timeout=5)
PY
done
touch $NK_SANDBOX/seed/demo/__init__.py
cat > $NK_SANDBOX/seed/tests/test_calls.py <<'PY'
import unittest

from demo import news, weather


class Session:
    def get(self, url, **kw):
        return ("get", url)

    def post(self, url, **kw):
        return ("post", url)

    def delete(self, url, **kw):
        return ("delete", url)


class CallsTest(unittest.TestCase):
    def test_calls(self):
        for mod in (weather, news):
            self.assertEqual(mod.fetch(Session(), "u"), ("get", "u"))
            self.assertEqual(mod.send(Session(), "u", {}), ("post", "u"))
            self.assertEqual(mod.remove(Session(), "u"), ("delete", "u"))
PY
(cd $NK_SANDBOX/seed && git init -q -b main && git add -A && git -c user.name=sandbox -c user.email=sandbox@localhost commit -q -m "seed")
git clone -q --bare $NK_SANDBOX/seed $NK_SANDBOX/origin.git
git clone -q $NK_SANDBOX/origin.git $NK_SANDBOX/fork
git -C $NK_SANDBOX/fork config user.name sandbox
git -C $NK_SANDBOX/fork config user.email sandbox@localhost

export SANDBOX_ORIGIN=$NK_SANDBOX/origin.git SANDBOX_PORT=${SANDBOX_PORT:-8765}
node scripts/sandbox/server.ts &
server=$!
trap 'kill $server 2>/dev/null' EXIT

cat > $NK_SANDBOX/sandbox.env <<ENV
PATH=$PWD/scripts/sandbox/bin:$PATH
SONAR_TOKEN=sandbox
NVIDIA_API_KEY=sandbox
NK_SONAR_URL=http://127.0.0.1:$SANDBOX_PORT
NK_MODEL_URL=http://127.0.0.1:$SANDBOX_PORT/v1
NK_FORK_SLUG=sandbox/demo
NK_FORK_PATH=$NK_SANDBOX/fork
NK_BASE=main
NK_SONAR_PROJECT=sandbox
NK_STATE=$NK_SANDBOX/sandbox
NK_WORK=$NK_SANDBOX/work
NK_TIRION=$PWD/scripts/sandbox/bin/tirion
NK_PYTHON=$PWD/scripts/sandbox/bin/python
NK_FIX_MODELS=sandbox
NK_REVIEW_MODEL=sandbox
ENV
set -a; source $NK_SANDBOX/sandbox.env; set +a
echo "[]" > $NK_STATE/baseline.json
sleep 1

KILLS=${KILLS:-3} MINUTES=${MINUTES:-15} GAP=${GAP:-30} FORKS=$NK_SANDBOX/sandbox.env zsh scripts/plugtest.sh
rc=$?
echo "sandbox origin main now:"
git -C $NK_SANDBOX/origin.git log --oneline main
exit $rc
