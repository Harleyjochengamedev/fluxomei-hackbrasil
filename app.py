import http.server
import socketserver
import webbrowser

PORT = 8000

class Handler(http.server.SimpleHTTPRequestHandler):
    pass

if __name__ == "__main__":
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}"
        print(f"Servidor FluxoMEI rodando em {url}")
        print("Pressione Ctrl+C para encerrar.")
        webbrowser.open(url)
        httpd.serve_forever()