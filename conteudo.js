/* =====================================================================
   EDITE AQUI: todos os textos e fotos do site ficam neste arquivo.
   - Troque o que está entre aspas "assim".
   - Coloque as fotos na pasta  fotos/  com os mesmos nomes de arquivo
     usados abaixo (ou mude os nomes aqui).
   - Se uma foto não existir, o site mostra um espaço indicando
     qual arquivo colocar ali.
   ===================================================================== */

window.CONTEUDO = {
  // Nome dela, do jeito que você quer que apareça grande no topo
  nome: "Maria Júlia",

  // Data do aniversário dela: ANO-MÊS-DIA
  dataAniversario: "2027-01-04",

  // Música (opcional). Ex.: "musica/nossa-musica.mp3". Deixe "" para não ter.
  musica: "",

  carta: {
    titulo: "Antes de tudo",
    paragrafos: [
      "Eu quis te dar alguma coisa que não coubesse num cartão. Então fiz este cantinho, só seu.",
      "Aqui embaixo tem flores, pedaços da nossa história, umas coisas que eu amo em você e, lá no final, uma vela esperando o seu pedido.",
      "Rola devagar. Hoje não tem pressa nenhuma."
    ],
    assinatura: "Com amor, eu"
  },

  // O buquê 3D que abre conforme ela rola a página
  buque: {
    titulo: "Margaridas pra você",
    frase: "Flor de verdade dura uma semana. Essas abrem de novo toda vez que você passar por aqui."
  },

  historia: {
    // Vira a capa de um álbum que se folheia conforme a rolagem
    titulo: "Nossa história",
    subtitulo: "até aqui",
    momentos: [
      { foto: "fotos/momento-1.jpg" },
      { foto: "fotos/momento-2.jpg" },
      { foto: "fotos/momento-3.jpg" },
      { foto: "fotos/momento-4.jpg" },
      { foto: "fotos/momento-5.jpg" }
    ]
  },

  motivos: {
    titulo: "Coisas que eu amo em você",
    lista: [
      "O sorriso marcante e encantandor.",
      "Você lembra de tudo que eu falo, até do que eu esqueço.",
      "Seu abraço que me conforta.",
      "A coragem que você tem pra começar coisas novas.",
      "A tagarela que quando começa falar não para kkkk.",
      "E, principalmente, você."
    ]
  },

  final: {
    convite: "Faz um pedido e apaga a vela.",
    botao: "Apagar a vela",
    titulo: "Feliz aniversário",          // o nome dela é adicionado automaticamente
    texto: "Que esse ano te devolva tudo o que você me dá todo dia: calma, risada e vontade de querer ficar para sempre.",
    assinatura: "Te amo mil milhões."
  }
};
