/* Monta o site a partir do conteudo.js. Você não precisa editar este arquivo. */
(() => {
  const C = window.CONTEUDO || {};
  const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }

  /* Foto, ou um espaço dizendo qual arquivo colocar ali */
  function foto(caminho, descricao, eager) {
    const caixa = criar("div", "foto");
    const vazio = () => {
      caixa.classList.add("foto--vazia");
      caixa.replaceChildren();
      const aviso = criar("p", "foto__aviso", "Coloque uma foto em");
      aviso.append(criar("code", null, caminho || "fotos/…"));
      caixa.append(aviso);
      caixa.dataset.vazia = "1";
    };
    if (!caminho) { vazio(); return caixa; }
    const img = new Image();
    img.alt = descricao || "";
    img.decoding = "async";
    if (!eager) img.loading = "lazy";
    img.addEventListener("error", vazio, { once: true });
    img.addEventListener("load", () => window.dispatchEvent(new Event("resize")), { once: true });
    img.src = caminho;
    caixa.append(img);
    return caixa;
  }

  /* ---------------- Abertura ---------------- */
  const nome = C.nome || "";
  document.title = `Feliz aniversário, ${nome}`;
  $("hero-titulo").setAttribute("aria-label", `Feliz aniversário, ${nome}`);

  const nomeEl = $("hero-nome");
  let indiceLetra = 0;
  nome.split(/\s+/).filter(Boolean).forEach((palavra, p) => {
    if (p) nomeEl.append(" ");
    const pal = criar("span", "palavra");
    [...palavra].forEach((letra) => {
      const s = criar("span", "letra", letra);
      s.style.setProperty("--i", indiceLetra++);
      pal.append(s);
    });
    nomeEl.append(pal);
  });
  document.documentElement.style.setProperty("--letras", nome.length);

  const [ano, mes, dia] = String(C.dataAniversario || "").split("-").map(Number);
  const data = ano ? new Date(ano, mes - 1, dia) : null;

  if (data) {
    $("hero-data").textContent = data.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
  }

  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  function juntar(partes) {
    if (partes.length <= 1) return partes.join("");
    return partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1];
  }

  function atualizarContagem() {
    const alvo = $("contagem");
    if (!data) { alvo.textContent = ""; return; }
    const agora = new Date();
    const fimDoDia = new Date(data.getFullYear(), data.getMonth(), data.getDate() + 1);

    if (agora >= data && agora < fimDoDia) {
      alvo.innerHTML = "<strong>Hoje é o seu dia.</strong> E tudo aqui embaixo é pra você.";
      return;
    }
    if (agora >= fimDoDia) {
      alvo.textContent = "Seu dia já passou, mas este cantinho continua sendo seu.";
      return;
    }
    let resto = Math.floor((data - agora) / 60000);
    const d = Math.floor(resto / 1440); resto -= d * 1440;
    const h = Math.floor(resto / 60);
    const m = resto - h * 60;
    const partes = [];
    if (d) partes.push(plural(d, "dia", "dias"));
    if (h) partes.push(plural(h, "hora", "horas"));
    if (m || !partes.length) partes.push(plural(m, "minuto", "minutos"));
    const falta = d + h + m === 1 ? "Falta" : "Faltam";
    alvo.textContent = "";
    alvo.append(`${falta} `, criar("strong", null, juntar(partes)), " para o seu dia.");
  }
  atualizarContagem();
  setInterval(atualizarContagem, 20000);

  /* ---------------- Carta ---------------- */
  const carta = C.carta || {};
  $("carta-titulo").textContent = carta.titulo || "";
  (carta.paragrafos || []).forEach((p) => $("carta-texto").append(criar("p", null, p)));
  $("carta-assinatura").textContent = carta.assinatura || "";

  /* ---------------- Buquê ---------------- */
  const buque = C.buque || {};
  $("buque-titulo").textContent = buque.titulo || "";
  $("buque-frase").textContent = buque.frase || "";

  /* ---------------- História: álbum que se folheia ---------------- */
  const historia = C.historia || {};
  const corpoLivro = document.querySelector("#livro .livro__corpo");
  const face = (lado, classes, filho) => {
    const f = criar("div", `face ${lado} ${classes}`);
    if (filho) f.append(filho);
    return f;
  };
  const tituloCapa = criar("h2", null);
  tituloCapa.id = "historia-titulo";
  tituloCapa.append(criar("strong", null, historia.titulo || ""), criar("em", null, historia.subtitulo || ""));
  tituloCapa.setAttribute("aria-label", [historia.titulo, historia.subtitulo].filter(Boolean).join(", "));
  const guarda = () => criar("div", "guarda");

  // sequência de faces: capa, verso da capa, fotos... a última fica fixa à direita
  const faces = [
    face("frente", "capa-tecido capa-titulo", tituloCapa),
    face("verso", "capa-tecido", guarda()),
    ...(historia.momentos || []).map((m, i) => foto(m.foto, `Foto ${i + 1} da nossa história`, true))
  ];
  if (faces.length % 2 === 0) faces.push(guarda());
  corpoLivro.append(criar("div", "livro__tabua capa-tecido"), criar("div", "livro__bloco"));
  const baseLivro = criar("div", "livro__base pagina");
  baseLivro.append(faces.pop());
  corpoLivro.append(baseLivro);
  const folhasLivro = [];
  for (let k = 0; k < faces.length; k += 2) {
    const folha = criar("div", k === 0 ? "folha folha--capa" : "folha");
    const embrulhar = (f, lado) => (f.classList.contains("face") ? f : face(lado, "pagina", f));
    folha.append(embrulhar(faces[k], "frente"), embrulhar(faces[k + 1], "verso"));
    folhasLivro.push(folha);
  }
  [...folhasLivro].reverse().forEach((f) => corpoLivro.append(f));
  $("historia").style.setProperty("--folhas", folhasLivro.length);

  /* ---------------- Motivos ---------------- */
  const motivos = C.motivos || {};
  $("motivos-titulo").textContent = motivos.titulo || "";
  const itensMotivos = (motivos.lista || []).map((t) => {
    const li = criar("li", null, t);
    $("motivos-lista").append(li);
    return li;
  });

  /* ---------------- Final ---------------- */
  const fim = C.final || {};
  $("final-convite").textContent = fim.convite || "";
  $("apagar").textContent = fim.botao || "Apagar a vela";
  $("final-titulo").textContent = `${fim.titulo || "Feliz aniversário"}, ${nome}.`;
  $("final-texto").textContent = fim.texto || "";
  $("final-assinatura").textContent = fim.assinatura || "";

  const secFinal = $("final");
  const vela = $("vela");
  $("apagar").addEventListener("click", () => {
    vela.classList.add("apagada");
    secFinal.classList.add("apagada");
    $("final-antes").hidden = true;
    $("final-depois").hidden = false;
    $("final-titulo").focus({ preventScroll: true });
  });
  $("acender").addEventListener("click", () => {
    vela.classList.remove("apagada");
    secFinal.classList.remove("apagada");
    $("final-depois").hidden = true;
    $("final-antes").hidden = false;
    $("apagar").focus({ preventScroll: true });
  });

  /* ---------------- Música (opcional) ---------------- */
  if (C.musica) {
    const audio = new Audio(C.musica);
    audio.loop = true;
    const botao = $("musica");
    botao.hidden = false;
    botao.addEventListener("click", () => {
      if (audio.paused) {
        audio.play();
        botao.textContent = "Pausar a música";
        botao.setAttribute("aria-pressed", "true");
      } else {
        audio.pause();
        botao.textContent = "Tocar nossa música";
        botao.setAttribute("aria-pressed", "false");
      }
    });
  }

  /* ---------------- Rolagem ---------------- */
  const secHistoria = $("historia");
  const celular = window.matchMedia("(max-width: 760px)");
  const saida = (t) => 1 - Math.pow(1 - t, 3);
  const entradaSaida = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const trecho = (p, a, b) => limitar((p - a) / (b - a), 0, 1);
  const mix = (a, b, t) => a + (b - a) * t;

  // álbum: cada trecho de rolagem vira uma folha
  function folhear(p) {
    const L = folhasLivro.length, ini = 0.12, fim = 0.92, janela = (fim - ini) / L;
    folhasLivro.forEach((f, k) => {
      const t = entradaSaida(trecho(p, ini + k * janela, ini + (k + 0.85) * janela));
      const z = t < 0.5 ? (L - k) * 1.5 : (k + 1) * 1.5;
      f.style.transform = `translateZ(${z}px) rotateY(${-180 * t}deg)`;
      f.style.setProperty("--dobra", (Math.sin(t * Math.PI) * 0.9).toFixed(3));
    });
    const capa = entradaSaida(trecho(p, ini, ini + janela * 0.85));
    const entrada = saida(trecho(p, 0, ini));
    // fechado, o livro fica centralizado; aberto, a lombada vai para o meio (no celular, só a página da direita)
    const desloc = celular.matches ? -0.5 : mix(-0.5, 0, capa);
    corpoLivro.style.transform = `translateX(calc(var(--pw) * ${desloc})) translateY(${mix(40, 0, entrada)}px) rotateX(${mix(28, 8, entrada)}deg) scale(${mix(0.9, 1, entrada)})`;
  }

  function aoRolar() {
    const alturaTela = document.documentElement.clientHeight;

    const r = secHistoria.getBoundingClientRect();
    if (r.bottom > -50 && r.top < alturaTela + 50) {
      const percurso = secHistoria.offsetHeight - alturaTela;
      folhear(percurso > 0 ? limitar(-r.top / percurso, 0, 1) : 1);
    }

    // motivos: cada frase acende ao passar pelo meio da tela
    const meio = alturaTela * 0.5;
    for (const li of itensMotivos) {
      const b = li.getBoundingClientRect();
      if (b.bottom < -alturaTela || b.top > alturaTela * 2) continue;
      const distancia = Math.abs(b.top + b.height / 2 - meio) / (alturaTela * 0.42);
      const foco = limitar(1 - distancia, 0, 1);
      li.style.setProperty("--foco", (foco * foco * (3 - 2 * foco)).toFixed(3));
    }
  }

  folhear(0);
  aoRolar();
  window.addEventListener("resize", aoRolar);

  let lenis = null;
  if (!reduzirMovimento && typeof window.Lenis === "function") {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", aoRolar);
    const quadro = (t) => { lenis.raf(t); requestAnimationFrame(quadro); };
    requestAnimationFrame(quadro);
  } else {
    let pendente = false;
    window.addEventListener("scroll", () => {
      if (pendente) return;
      pendente = true;
      requestAnimationFrame(() => { pendente = false; aoRolar(); });
    }, { passive: true });
  }

  // links internos (ex.: "Role para começar") com a mesma rolagem suave
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const alvo = document.querySelector(a.getAttribute("href"));
      if (!alvo || !lenis) return;
      e.preventDefault();
      lenis.scrollTo(alvo, { duration: 1.6 });
    });
  });
})();
