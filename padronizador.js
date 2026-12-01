
/*
 EXAMES NEFRO
 Motor inicial de padronização.
 Processamento local, sem API e sem custos.
*/

const EXAMES_NEFRO = {

  // Abreviações dos exames
  aliases: {
    "hemoglobina": "Hb",
    "hb": "Hb",
    "hematocrito": "Ht",
    "ht": "Ht",
    "plaquetas": "Plaq",
    "plaq": "Plaq",
    "leucocitos": "Leuco",
    "leuco": "Leuco",
    "creatinina": "Cr",
    "cr": "Cr",
    "ureia": "Ur",
    "ur": "Ur",
    "sodio": "Na",
    "na": "Na",
    "potassio": "K",
    "cloro": "Cl",
    "calcio total": "CaT",
    "calcio ionizado": "CaI",
    "fosforo": "P",
    "magnesio": "Mg",
    "glicemia": "Glic",
    "pcr": "PCR",
    "fosfatase alcalina": "FA",
    "tacrolimus": "Tacro",
    "lactato": "Lact",
    "ferro": "Fe",
    "capacidade de fixacao do ferro": "CTFF",
    "colesterol total": "CT",
    "ldl": "LDL",
    "hdl": "HDL",
    "triglicerideos": "TG"
  },

  // Normaliza os nomes para facilitar o reconhecimento
  normalizarNome(nome) {
    return nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  },

  // Reconhece exames escritos como:
  // Creatinina: 1,2
  // Hemoglobina: 10,5
  lerLinha(linha) {
    const separador = linha.match(/^(.+?)\s*[:=]\s*(.+)$/);

    if (!separador) {
      return null;
    }

    const nome = this.normalizarNome(separador[1]);
    const valor = separador[2].trim();

    const abreviacao = this.aliases[nome];

    if (!abreviacao || !valor) {
      return null;
    }

    return {
      nome: abreviacao,
      valor: valor
    };
  },

  // Organiza os exames
  processar(texto) {
    const linhas = texto
      .split(/\r?\n/)
      .map(linha => linha.trim())
      .filter(Boolean);

    const encontrados = [];
    const naoReconhecidos = [];

    for (const linha of linhas) {
      const exame = this.lerLinha(linha);

      if (exame) {
        encontrados.push(exame);
      } else {
        naoReconhecidos.push(linha);
      }
    }

    // Não gera um resultado parcial se houver
    // linhas que ainda não sabemos interpretar.
    if (naoReconhecidos.length > 0) {
      return {
        sucesso: false,
        mensagem:
          "Existem informações que precisam ser reconhecidas antes da padronização.",
        pendentes: naoReconhecidos
      };
    }

    if (encontrados.length === 0) {
      return {
        sucesso: false,
        mensagem: "Nenhum exame reconhecido."
      };
    }

    // Hemograma sempre primeiro
    const ordem = [
      "Hb", "Ht", "Plaq", "Leuco"
    ];

    encontrados.sort((a, b) => {
      const posA = ordem.indexOf(a.nome);
      const posB = ordem.indexOf(b.nome);

      const prioridadeA = posA === -1 ? 999 : posA;
      const prioridadeB = posB === -1 ? 999 : posB;

      return prioridadeA - prioridadeB;
    });

    const resultado = encontrados
      .map(exame => `${exame.nome} ${exame.valor}`)
      .join(" | ");

    return {
      sucesso: true,
      resultado
    };
  }
};

// Disponibiliza o mecanismo para a página
window.EXAMES_NEFRO = EXAMES_NEFRO;
