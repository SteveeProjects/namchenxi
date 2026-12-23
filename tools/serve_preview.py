"""Serve the standalone preview and optional review downloads locally."""
import argparse
import re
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
        self._audio_range = None
        if self.path in ('','/'):
            self.send_response(302)
            self.send_header('Location','/game/')
            self.end_headers()
            return None
        path = Path(self.translate_path(self.path))
        match = re.fullmatch(r'bytes=([0-9]{0,10})-([0-9]{0,10})', self.headers.get('Range', ''))
        if not (match and any(match.groups()) and path.suffix.lower() == '.mp3' and path.is_file()):
            return super().send_head()
        size = path.stat().st_size
        suffix = not match[1]
        start = max(0, size - int(match[2])) if suffix else int(match[1])
        end = min(int(match[2]), size - 1) if match[2] and not suffix else size - 1
        if start > end:
            self.send_response(416)
            self.send_header('Content-Range', f'bytes */{size}')
            self.end_headers()
            return None
        stream = path.open('rb')
        stream.seek(start)
        self._audio_range = end - start + 1
        self.send_response(206)
        self.send_header('Content-Type', 'audio/mpeg')
        self.send_header('Content-Length', str(self._audio_range))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        return stream

    def copyfile(self, source, outputfile):
        left = self._audio_range
        if left is None:
            return super().copyfile(source, outputfile)
        while left:
            data = source.read(min(left, 65536))
            if not data:
                break
            outputfile.write(data)
            left -= len(data)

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
