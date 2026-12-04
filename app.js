// Lê dados.json e preenche a página conforme data-pagina no <body>
(async function () {
  const d = await fetch("dados.json").then(r => r.json());
  const S = d.site, P = d.pessoa;
  const base = `https://github.com/${S.usuario}/${S.repo}`;
  const editarGH = (caminho) => `${base}/edit/${S.branch}/${caminho}`;

  const $ = (id) => document.getElementById(id);

  function el(tag, attrs = {}, texto = "") {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (texto) e.textContent = texto;
    return e;
  }
  function botao(rotulo, href, classe = "btn") {
    return el("a", { class: classe, href, target: "_blank", rel: "noopener" }, rotulo);
  }

  // Isso aqui monta os botões de um projeto a partir dos campos preenchidos
  function botoesProjeto(p) {
    const b = [];
    if (p.arxiv) {
      b.push(botao("arXiv", `https://arxiv.org/abs/${p.arxiv}`, "btn primario"));
      b.push(botao("PDF (arXiv)", `https://arxiv.org/pdf/${p.arxiv}`));
    }
    if (p.doi) b.push(botao("DOI", `https://doi.org/${p.doi}`));
    if (p.pdf) b.push(botao("PDF", p.pdf));
    if (p.repo) b.push(botao("GitHub", `https://github.com/${p.repo}`, p.arxiv ? "btn" : "btn primario"));
    if (p.demo) b.push(botao("Demo", p.demo));
    return b;
  }

  function preencherPessoa() {
    if ($("nome")) { $("nome").textContent = P.nome; document.title = P.nome; }
    if ($("cargo")) $("cargo").textContent = P.cargo;
    if ($("bio")) $("bio").textContent = P.bio;
    if ($("contatos")) P.contatos.forEach(c => $("contatos").appendChild(botao(c.nome, c.url, "btn")));
    if ($("email")) $("email").replaceChildren("Email: ", el("a", { href: `mailto:${P.email}` }, P.email));
    if ($("pesquisa")) $("pesquisa").replaceChildren(...P.pesquisa.map(t => el("li", {}, t)));
    if ($("cv-pdf")) $("cv-pdf").href = P.cv.pdf;
    if ($("cv-edit")) $("cv-edit").href = editarGH(P.cv.fonte);
    if ($("editar-dados")) $("editar-dados").href = editarGH("dados.json");
    if ($("rodape")) $("rodape").textContent = `© ${new Date().getFullYear()} ${P.nome}`;
  }

  // Já nessa página á pagina "minimalista": Faz uma lista simples dos projetos
  function renderMinimal() {
    $("projetos").replaceChildren(...d.projetos.map(p => {
      const li = el("li");
      const primeiro = p.arxiv ? `https://arxiv.org/abs/${p.arxiv}` : (p.repo ? `https://github.com/${p.repo}` : p.pdf || "#");
      li.appendChild(el("a", { class: "titulo", href: primeiro, target: "_blank", rel: "noopener" }, p.titulo));
      li.appendChild(el("span", { class: "ano" }, `${p.ano} · ${p.status || ""}`));
      return li;
    }));
  }

  // Página de projeto: cards com tags, resumo e botões
  function renderProjeto() {
    const todas = ["Todos", ...new Set(d.projetos.flatMap(p => p.tags || []))];
    let atual = "Todos";

    function desenhar() {
      $("filtros").replaceChildren(...todas.map(t => {
        const b = el("button", { class: "btn" + (t === atual ? " ativo" : ""), type: "button" }, t);
        b.onclick = () => { atual = t; desenhar(); };
        return b;
      }));
      const visiveis = d.projetos.filter(p => atual === "Todos" || (p.tags || []).includes(atual));
      $("projetos").replaceChildren(...visiveis.map(p => {
        const card = el("div", { class: "projeto-card" });
        card.appendChild(el("h2", {}, p.titulo));
        card.appendChild(el("div", { class: "status" }, `${p.ano} · ${p.status || ""}`));
        card.appendChild(el("p", {}, p.resumo));
        if (p.tags) card.appendChild(el("div", {}, ...p.tags.map(t => el("span", { class: "tag" }, t))));
        const btns = el("div", { class: "btns" });
        botoesProjeto(p).forEach(b => btns.appendChild(b));
        card.appendChild(btns);
        return card;
      }));
    }
    desenhar();
  }

  // Página acadêmica: projetos em lista, publicações com BibTeX
  function renderAcademico() {
    $("projetos").replaceChildren(...d.projetos.map(p => {
      const item = el("div", { class: "item" });
      item.appendChild(el("h3", {}, p.titulo));
      item.appendChild(el("div", { class: "meta" }, `${p.ano} · ${p.status || ""}`));
      item.appendChild(el("p", {}, p.resumo));
      const btns = el("div", { class: "btns" });
      botoesProjeto(p).forEach(b => btns.appendChild(b));
      item.appendChild(btns);
      return item;
    }));

    const tipos = ["Todos", ...new Set(d.artigos.map(a => a.tipo))];
    let atual = "Todos";
    function desenharArtigos() {
      $("filtros-artigos").replaceChildren(...tipos.map(t => {
        const b = el("button", { class: "btn" + (t === atual ? " ativo" : ""), type: "button" }, t);
        b.onclick = () => { atual = t; desenharArtigos(); };
        return b;
      }));
      const visiveis = d.artigos.filter(a => atual === "Todos" || a.tipo === atual);
      $("artigos").replaceChildren(...visiveis.map(a => {
        const item = el("div", { class: "item" });
        item.appendChild(el("h3", {}, a.titulo));
        item.appendChild(el("div", { class: "meta" }, `${a.autores} · ${a.veiculo} · ${a.ano}`));
        item.appendChild(el("p", {}, a.resumo));
        const btns = el("div", { class: "btns" });
        if (a.doi) btns.appendChild(botao("DOI", `https://doi.org/${a.doi}`, "btn primario"));
        if (a.pdf) btns.appendChild(botao("PDF", a.pdf));
        if (a.bibtex) {
          const bib = el("pre", { class: "bibtex" }, a.bibtex);
          const b = el("button", { class: "btn", type: "button" }, "BibTeX");
          b.onclick = () => bib.classList.toggle("aberto");
          btns.appendChild(b);
          item.appendChild(btns);
          item.appendChild(bib);
        } else {
          item.appendChild(btns);
        }
        return item;
      }));
    }
    desenharArtigos();
  }

  preencherPessoa();
  const pagina = document.body.dataset.pagina;
  if (pagina === "minimal") renderMinimal();
  if (pagina === "projeto") renderProjeto();
  if (pagina === "academico") renderAcademico();
})().catch(() => {
  document.body.insertAdjacentText("beforeend", "Não foi possível carregar dados.json.");
});
