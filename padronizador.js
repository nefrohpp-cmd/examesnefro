
/*
 EXAMES NEFRO
 VERSÃO 2 - HEMOGRAMA
 Processamento local, sem API paga.
*/

const EXAMES_NEFRO = {

  normalizarNome(nome) {
    return nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  },

  aliases: {
    "hemoglobina": "Hb",
    "hb": "Hb",
    "hematocrito": "Ht",
    "ht": "Ht",
    "plaquetas": "Plaq",
    "plaq": "Plaq",
    "leucocitos": "Leuco",
    "leucocitos totais": "Leuco",
    "leuco": "Leuco",

    "creatinina": "Cr",
    "ureia": "Ur",
    "sodio": "Na",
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

  diferencial: {
    "segmentados": "Seg",
    "neutrofilos": "Seg",
    "linfocitos": "Linf",
    "monocitos": "Mono",
    "eosinofilos": "Eos",
    "basofilos": "Baso",
    "bastoes": "Bast"
  },

  processar(texto) {
    const linhas = texto
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    const exames = {};
    const percentuais = {};
    const absolutos = {};
    const erros = [];

    const ignorar = [
      "vcm", "hcm", "chcm", "rdw"
    ];

    for (const linha of linhas) {
      const separador = linha.match(/^(.+?)\s*[:=]\s*(.+)$/);

      if (!separador) {
        erros.push(linha);
        continue;
      }

      const nomeOriginal = this.normalizarNome(separador[1]);
      const valor = separador[2].trim();

      if (!valor) {
        erros.push(linha);
        continue;
      }

      // Índices que não devem aparecer
      if (ignorar.includes(nomeOriginal)) {
        continue;
      }

      // Diferencial absoluto
      const absoluto = nomeOriginal.match(
        /^(.*?)\s+(?:absoluto|absolutos)$/
      );

      if (absoluto) {
        const base = this.diferencial[absoluto[1]];

        if (base) {
          if (absolutos[base]) {
            erros.push(linha);
          } else {
            absolutos[base] = valor;
          }
          continue;
        }
      }

      // Diferencial percentual
      const diferencial = this.diferencial[nomeOriginal];

      if (diferencial) {
        if (percentuais[diferencial]) {
          erros.push(linha);
        } else {
          percentuais[diferencial] = valor.replace(/\s*%$/, "");
        }
        continue;
      }

      // Exames convencionais
      const abreviacao = this.aliases[nomeOriginal];

      if (abreviacao) {
        if (exames[abreviacao]) {
          erros.push(linha);
        } else {
          exames[abreviacao] = valor;
        }
        continue;
      }

      erros.push(linha);
    }

    if (erros.length) {
      return {
        sucesso: false,
        mensagem: "Existem linhas não reconhecidas ou duplicadas.",
        pendentes: erros
      };
    }

    // Montagem do hemograma
    const hemograma = [];

    for (const nome of ["Hb", "Ht", "Plaq"]) {
      if (exames[nome]) {
        hemograma.push(`${nome} ${exames[nome]}`);
      }
    }

    if (exames.Leuco) {
      const ordem = [
        "Seg", "Linf", "Mono", "Eos", "Baso", "Bast"
      ];

      const celulas = [];

      for (const nome of ordem) {
        if (percentuais[nome] && absolutos[nome]) {
          celulas.push(
            `${nome} ${percentuais[nome]} - ${absolutos[nome]}`
          );
        } else if (percentuais[nome]) {
          celulas.push(`${nome} ${percentuais[nome]}`);
        } else if (absolutos[nome]) {
          return {
            sucesso: false,
            mensagem:
              `Falta o percentual de ${nome} para apresentar o valor absoluto com segurança.`
          };
        }
      }

      const diferencialTexto = celulas.length
        ? ` (${celulas.join("; ")})`
        : "";

      hemograma.push(`Leuco ${exames.Leuco}${diferencialTexto}`);
    } else if (
      Object.keys(percentuais).length ||
      Object.keys(absolutos).length
    ) {
      return {
        sucesso: false,
        mensagem:
          "Foi informado diferencial de leucócitos, mas falta o total de leucócitos."
      };
    }

    // Demais exames
    const ordemRestante = [
      "Cr", "Ur", "Na", "K", "Cl", "CaT", "CaI",
      "P", "Mg", "Glic", "PCR", "FA", "Tacro",
      "Lact", "Fe", "CTFF", "CT", "LDL", "HDL", "TG"
    ];

    const outros = [];

    for (const nome of ordemRestante) {
      if (exames[nome]) {
        outros.push(`${nome} ${exames[nome]}`);
      }
    }

    const resultado = [...hemograma, ...outros].join(" | ");

    if (!resultado) {
      return {
        sucesso: false,
        mensagem: "Nenhum exame reconhecido."
      };
    }

    return {
      sucesso: true,
      resultado
    };
  }
};

window.EXAMES_NEFRO = EXAMES_NEFRO;
