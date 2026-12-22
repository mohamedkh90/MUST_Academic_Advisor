"""Local HTTP server for the Python Academic Advisor. Python 3.10+, no packages required."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from inference_engine import KB, recommend, plan_semester, check_prerequisites, assess_risk

STATIC = Path(__file__).parent / 'static'


class Handler(BaseHTTPRequestHandler):
    def send_data(self, status, data, content_type):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def json(self, status, obj):
        self.send_data(status, json.dumps(obj, ensure_ascii=False).encode('utf-8'), 'application/json; charset=utf-8')

    def do_GET(self):
        if self.path == '/api/config':
            return self.json(200, {**KB, 'mode': 'python', 'engine': 'Forward chaining + academic planning rules'})
        if self.path == '/health':
            return self.json(200, {'status': 'ok', 'application': 'MUST Smart Academic Advisor'})
        files = {
            '/': ('index.html', 'text/html'),
            '/style.css': ('style.css', 'text/css'),
            '/app.js': ('app.js', 'text/javascript')
        }
        if self.path not in files:
            return self.json(404, {'error': 'Not found'})
        name, mime = files[self.path]
        return self.send_data(200, (STATIC / name).read_bytes(), mime + '; charset=utf-8')

    def do_POST(self):
        routes = {
            '/api/recommend': lambda body: recommend(body),
            '/api/what-if': lambda body: recommend(body.get('answers')),
            '/api/plan': lambda body: plan_semester(body.get('program'), body.get('completed', []), body.get('limit', 3)),
            '/api/prerequisite-check': lambda body: check_prerequisites(body.get('module_id'), body.get('completed', [])),
            '/api/risk': lambda body: assess_risk(body.get('gpa'), body.get('failed_courses'), body.get('completed_credits'))
        }
        if self.path not in routes:
            return self.json(404, {'error': 'Not found'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 16384:
                raise ValueError('Invalid request size.')
            body = json.loads(self.rfile.read(size).decode('utf-8'))
            if not isinstance(body, dict):
                raise ValueError('Request body must be a JSON object.')
            result = routes[self.path](body)
        except (ValueError, TypeError, UnicodeError, json.JSONDecodeError) as exc:
            return self.json(400, {'error': str(exc)})
        return self.json(200, result)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    print(f'Python advisor: http://127.0.0.1:{args.port}', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
