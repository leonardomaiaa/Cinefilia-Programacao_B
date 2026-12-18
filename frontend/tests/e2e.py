"""Teste ponta a ponta do frontend (Playwright). Uso: python3 tests/e2e.py [URL]  (padrão http://localhost:5173)"""
import sys, os, base64
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
OUT = os.path.join(os.path.dirname(__file__), "screenshots"); os.makedirs(OUT, exist_ok=True)
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
FILES = os.path.join(os.path.dirname(__file__), "fixtures"); os.makedirs(FILES, exist_ok=True)
open(f"{FILES}/capa.png", "wb").write(PNG)
open(f"{FILES}/falso.png", "wb").write(b"isto nao e uma imagem")   # extensão .png, conteúdo de texto
open(f"{FILES}/nota.txt", "wb").write(b"texto")
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""))

def login(page, email, pw):
    page.goto(URL + "/#/entrar"); page.fill("input[name=email]", email); page.fill("input[name=password]", pw)
    page.click("form[data-form=login] button"); page.wait_for_selector("text=Sair")

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1100, "height": 900}); page = ctx.new_page()
    page.on("dialog", lambda d: d.accept())
    errors = []; page.on("pageerror", lambda e: errors.append(str(e)))

    # 1. Visitante
    page.goto(URL); page.wait_for_selector(".mv")
    check("home lista 3 filmes", page.locator(".mv").count() == 3)
    check("pôster quebrado/ausente vira cartaz de texto", page.locator("img.poster").count() == 0 and page.locator("div.poster").count() >= 3)
    check("home mostra avaliações recentes com comentários", page.locator(".stub").count() == 3)
    check("visitante não vê 'Meu diário'", page.locator("nav >> text=Meu diário").count() == 0)
    page.screenshot(path=f"{OUT}/01-home.png", full_page=True)
    page.click(".mv >> nth=0"); page.wait_for_selector("text=Minha avaliação")
    check("detalhe do filme pede login para avaliar", page.locator("text=para avaliar este filme").count() == 1)
    page.goto(URL + "/#/diario"); page.wait_for_selector("h1")
    check("rota protegida redireciona visitante ao login", page.url.endswith("#/entrar"))
    page.goto(URL + "/#/filmes/999"); page.wait_for_selector(".err")
    check("filme inexistente mostra o erro da API", "não existente" in page.inner_text(".err"))

    # 2. Cadastro
    page.goto(URL + "/#/cadastro")
    page.fill("input[name=name]", "Ana"); page.fill("input[name=email]", "ana@example.com"); page.fill("input[name=password]", "curta")
    page.eval_on_selector("form", "f => f.noValidate = true"); page.click("form button")
    page.wait_for_function("document.querySelector('.err').textContent.length>0")
    check("senha curta: erro da API aparece", "8 caracteres" in page.inner_text(".err"))
    page.fill("input[name=password]", "senha1234"); page.click("form button"); page.wait_for_selector("text=Sair")
    check("cadastro faz login automático", page.locator("nav >> text=Ana").count() == 1)
    page.goto(URL + "/#/cadastro"); page.fill("input[name=name]", "Ana2"); page.fill("input[name=email]", "ana@example.com"); page.fill("input[name=password]", "senha1234"); page.click("form button")
    page.wait_for_function("document.querySelector('.err').textContent.length>0")
    check("e-mail duplicado (409) mostra mensagem", "já cadastrado" in page.inner_text(".err"))

    # 3. Avaliação + XSS
    page.goto(URL + "/#/filmes/3"); page.wait_for_selector("form[data-form=review-new]")
    page.click("form[data-form=review-new] button.btn")
    page.wait_for_function("document.querySelector('.err').textContent.length>0")
    check("avaliar sem nota é bloqueado", "nota" in page.inner_text("form[data-form=review-new] .err"))
    page.click("label[for=s4]"); page.fill("#wd", "2026-12-05")
    page.fill("#tx", "<img src=x onerror=window.__xss=1> Muito bom"); page.click("form[data-form=review-new] button.btn")
    page.wait_for_selector("text=Avaliação salva")
    check("avaliação criada aparece na lista", page.locator(".stub:has-text('Ana')").count() == 1)
    check("texto da resenha é escapado (sem XSS)", page.evaluate("window.__xss") is None and page.locator(".stub img").count() == 0)
    check("nota média do filme atualizada", "4.5" in page.inner_text(".detail"))

    # 4. Comentários
    page.click(".stub:has-text('Roteiro impecável') >> text=Comentários"); page.wait_for_selector("input[name=text]")
    page.fill("input[name=text]", "Concordo, o porão!"); page.click("form[data-form=comment-new] button")
    page.wait_for_selector(".cm:has-text('Concordo, o porão!')")
    check("comentar avaliação de outra pessoa", True)
    check("contador de comentários atualiza", page.locator("text=Comentários (1)").count() == 1)
    check("usuário comum não pode excluir avaliação alheia", page.locator(".stub:has-text('Roteiro impecável') >> [data-act=del-review]").count() == 0)

    # 5. Diário
    page.click("nav >> text=Meu diário"); page.wait_for_selector(".stats")
    check("diário mostra 1 filme e nota média 4 (vinda da API)", page.inner_text(".stats div:nth-child(1) b") == "1" and page.inner_text(".stats div:nth-child(2) b") == "4")
    check("tendência com poucas avaliações = 'poucos dados'", page.inner_text(".stats .tr") == "poucos dados")
    check("favorito e gráficos de notas/meses aparecem", page.locator("text=Favorito:").count() == 1 and page.locator(".bar").count() == 6 and page.locator(".charts .bar:has-text('4★') b").inner_text() == "1")
    page.goto(URL + "/#/filmes/1"); page.wait_for_selector("text=Minha avaliação")
    check("usuário comum não vê envio de pôster", page.locator("input[type=file]").count() == 0)
    page.goto(URL + "/#/diario"); page.wait_for_selector(".stats")
    check("diário agrupa por mês", "dezembro de 2026" in page.inner_text("main").lower())
    page.screenshot(path=f"{OUT}/02-diario.png", full_page=True)

    # 6. Listas
    page.click("nav >> text=Listas"); page.fill("input[name=name]", "Quero assistir"); page.click("form[data-form=list-new] button")
    page.wait_for_selector("a:has-text('Quero assistir')")
    page.goto(URL + "/#/filmes/1"); page.wait_for_selector("form[data-form=add-to-list]")
    page.click("form[data-form=add-to-list] button"); page.wait_for_selector("text=Adicionado à lista")
    page.click("form[data-form=add-to-list] button"); page.wait_for_selector("text=já está na lista")
    check("filme duplicado na lista mostra erro 409", True)
    page.goto(URL + "/#/listas"); page.click("a:has-text('Quero assistir')"); page.wait_for_selector("h1:has-text('Quero assistir')"); page.wait_for_selector(".items li")
    check("lista mostra o filme adicionado na posição 1", "1. A Origem" in page.inner_text(".items"))
    page.screenshot(path=f"{OUT}/03-lista.png")
    page.click("text=Remover"); page.wait_for_selector("text=Lista vazia")
    page.click("text=Excluir lista"); page.wait_for_selector("text=Minhas listas")
    check("lista excluída some", page.locator("a:has-text('Quero assistir')").count() == 0)
    page.goto(URL + "/#/listas/1"); page.wait_for_selector(".err")
    check("lista de outra pessoa responde 404", "não encontrada" in page.inner_text(".err"))
    page.click("nav >> text=Sair"); page.wait_for_selector("nav >> text=Entrar")
    check("logout remove 'Meu diário'", page.locator("nav >> text=Meu diário").count() == 0)

    # 7. Admin
    login(page, "leonardo@example.com", "admin1234")
    page.goto(URL); page.wait_for_selector("summary")
    check("admin vê o cadastro de filme", page.locator("summary:has-text('Cadastrar filme')").count() == 1)
    page.click("summary")
    f = "form[data-form=movie-new]"
    page.fill(f"{f} [name=tmdb_id]", "155"); page.fill(f"{f} [name=title]", "Duplicado"); page.fill(f"{f} [name=release_year]", "2008"); page.click(f"{f} button")
    page.wait_for_function("document.querySelector('form[data-form=movie-new] .err').textContent.length>0")
    check("TMDB duplicado (409) mostra erro", "já existe" in page.inner_text(f"{f} .err"))
    page.fill(f"{f} [name=tmdb_id]", "603"); page.fill(f"{f} [name=title]", "Matrix"); page.click(f"{f} button")
    page.wait_for_selector(".mv:has-text('Matrix')")
    check("admin cadastra filme novo", page.locator(".mv").count() == 4)
    page.goto(URL + "/#/diario"); page.wait_for_selector(".charts")
    check("admin: média 4.5 e favorito A Origem (5★ mais recente)", page.inner_text(".stats div:nth-child(2) b") == "4.5" and "A Origem" in page.inner_text("p:has-text('Favorito')"))
    page.screenshot(path=f"{OUT}/02b-diario-admin.png", full_page=True)
    page.goto(URL + "/#/filmes/3"); page.wait_for_selector("input[type=file]")
    up = "form[data-form=poster-upload]"
    page.set_input_files(f"{up} input", f"{FILES}/nota.txt"); page.click(f"{up} button")
    page.wait_for_function("document.querySelector('.err').textContent.length>0")
    check("upload recusa tipo não suportado (no navegador)", "JPEG, PNG ou WebP" in page.inner_text(".err"))
    page.set_input_files(f"{up} input", f"{FILES}/falso.png"); page.click(f"{up} button")
    page.wait_for_function("document.querySelector('.err').textContent.includes('inválido')")
    check("upload recusa arquivo falso .png (validação do servidor)", "Formato de imagem inválido" in page.inner_text(".err"))
    page.set_input_files(f"{up} input", f"{FILES}/capa.png"); page.click(f"{up} button")
    page.wait_for_selector("img.poster")
    check("upload de imagem válida exibe o pôster", page.get_attribute("img.poster", "src").startswith("data:image/png;base64,"))
    page.screenshot(path=f"{OUT}/05-upload.png")
    page.click("text=Remover pôster"); page.wait_for_selector("div.poster")
    check("remover pôster volta ao cartaz de texto", page.locator("img.poster").count() == 0)
    page.goto(URL + "/#/"); page.wait_for_selector(".mv")
    page.click(".stub:has-text('Roteiro impecável') >> [data-act=del-review]"); page.wait_for_selector("text=Avaliação excluída")
    check("admin exclui avaliação de outra pessoa", page.locator("text=Roteiro impecável").count() == 0)
    page.click(".mv:has-text('Matrix')"); page.wait_for_selector("text=Excluir filme"); page.click("text=Excluir filme")
    page.wait_for_selector(".mv"); check("admin exclui filme", page.locator(".mv:has-text('Matrix')").count() == 0)

    # 8. Sessão expirada (token inválido) + mobile
    page.evaluate("localStorage.setItem('cf_token','invalido')"); page.goto(URL + "/#/listas"); page.reload(); page.wait_for_selector(".err, h1")
    check("token inválido derruba a sessão", page.locator("nav >> text=Entrar").count() == 1)
    m = b.new_context(viewport={"width": 375, "height": 800}).new_page(); m.goto(URL + "/#/filmes/1"); m.wait_for_selector("h1")
    check("mobile sem rolagem horizontal", m.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    m.screenshot(path=f"{OUT}/04-mobile-filme.png", full_page=True)
    check("sem erros de JavaScript", not errors, "; ".join(errors))
    b.close()

ok = sum(1 for _, c in results if c); print(f"\n{ok}/{len(results)} verificações passaram"); sys.exit(0 if ok == len(results) else 1)
