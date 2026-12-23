"""Test trusted lifecycle events in a separate Chromium session without forced foreground focus."""
import functools
import os
import subprocess
import tempfile
import threading
from http.server import ThreadingHTTPServer

from browser_support import OUTPUT,ROOT,QuietHandler,sync_playwright

serve=functools.partial(QuietHandler,directory=str(ROOT))
OUTPUT.mkdir(exist_ok=True)
with ThreadingHTTPServer(('127.0.0.1',0),serve) as server:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        base=f'http://127.0.0.1:{server.server_port}/'
        env=os.environ.copy()
        if not env.get('CHROMIUM_PATH'):
            with sync_playwright() as pw:
                env['CHROMIUM_PATH']=pw.chromium.executable_path
        with tempfile.TemporaryDirectory(prefix='sunline-mobile-') as profile:
            subprocess.run(['node',ROOT/'tests'/'background.js',base,profile,
                            OUTPUT/'after-resume.png'],check=True,env=env,timeout=220)
    finally:
        server.shutdown()
