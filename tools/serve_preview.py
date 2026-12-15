"""Serve the standalone preview and optional review downloads locally."""
import argparse
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, downloads=None, **kwargs):
        self.downloads = downloads
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        if self.downloads and urlsplit(path).path.startswith('/download/'):
            name = Path(unquote(urlsplit(path).path)).name
            return str(self.downloads / name)
        return super().translate_path(path)

    def send_head(self):
        if self.path in ('','/'):
            self.send_response(302)
            self.send_header('Location','/game/')
            self.end_headers()
            return None
        return super().send_head()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=3000)
    parser.add_argument('--bind',default='127.0.0.1')
    parser.add_argument('--open', action='store_true', help='Open the preview in the default browser')
    parser.add_argument('--downloads',type=Path)
    args=parser.parse_args()
    with ThreadingHTTPServer((args.bind,args.port),partial(Handler,downloads=args.downloads)) as server:
        address = '127.0.0.1' if args.bind == '0.0.0.0' else args.bind
        url = f'http://{address}:{server.server_port}/game/'
        print(url, flush=True)
        if args.open:
            webbrowser.open(url)
        server.serve_forever()
if __name__=='__main__':
    main()
