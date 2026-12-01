
/*
 EXAMES NEFRO
 VERSÃO 2.1 - CORREÇÃO DO HEMOGRAMA
*/

const EXAMES_NEFRO = {

  normalizarNome(nome) {
    return nome
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[_-]/g, " ")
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
    "segmentado": "Seg",
    "segmentados": "Seg",
    "neutrofilo": "Seg",
    "neutrofilos": "Seg",
    "neutrofilos segmentados": "Seg",
    "seg": "Seg",

    "linfocito": "Linf",
    "linfocitos": "Linf",
    "linf": "Linf",

    "monocito": "Mono",
    "monocitos": "Mono",
    "mono": "Mono",

    "eosinofilo": "Eos",
    "eosinofilos": "Eos",
    "eos": "Eos",

    "basofilo": "Baso",
    "basofilos": "Baso",
    "baso": "Baso",

    "bastao": "Bast",
    "bastoes": "Bast",
    "bast": "Bast"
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

    for (const linha of linhas) {

      const separador = linha.match(
        /^(.+?)\s*[:=]\s*(.+)$/
      );

      if (!separador) {
        erros.push(linha);
        continue;
      }

      const nome = this.normalizarNome(separador[1]);
      const valor = separador[2].trim();

      if (!valor) {
        erros.push(linha);
        continue;
      }

      // Ignorar índices não solicitados
      if (["vcm", "hcm", "chcm", "rdw"].includes(nome)) {
        continue;
      }

      // Reconhecimento de valores absolutos
      const absoluto = nome.match(
        /^(.*?)\s+(?:absoluto|absolutos)$/
      );

      if (absoluto) {
        const chave = this.diferencial[absoluto[1]];

        if (chave && !absolutos[chave]) {
          absolutos[chave] = valor;
          continue;
        }
      }

      // Reconhecimento do diferencial
      const chaveDiferencial = this.diferencial[nome];

      if (chaveDiferencial) {
        if (percentuais[chaveDiferencial]) {
          erros.push(linha);
        } else {
          percentuais[chaveDiferencial] =
            valor.replace(/\s*%$/, "");
        }
        continue;
      }

      // Reconhecimento dos demais exames
      const abreviacao = this.aliases[nome];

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
        mensagem: "Existem exames não reconhecidos ou duplicados.",
        pendentes: erros
      };
    }

    // Montagem do hemograma
    const resultado = [];

    ["Hb", "Ht", "Plaq"].forEach(nome => {
      if (exames[nome]) {
        resultado.push(`${nome} ${exames[nome]}`);
      }
    });

    if (exames.Leuco) {

      const ordem = [
        "Seg", "Linf", "Mono",
        "Eos", "Baso", "Bast"
      ];

      const celulas = [];

      for (const nome of ordem) {

        if (percentuais[nome] !== undefined) {

          let item = `${nome} ${percentuais[nome]}`;

          if (absolutos[nome] !== undefined) {
            item += ` - ${absolutos[nome]}`;
          }

          celulas.push(item);

        } else if (absolutos[nome] !== undefined) {

          return {
            sucesso: false,
            mensagem:
              `Valor absoluto de ${nome} informado sem percentual correspondente.`
          };
        }
      }

      const diferencial = celulas.length
        ? ` (${celulas.join("; ")})`
        : "";

      resultado.push(`Leuco ${exames.Leuco}${diferencial}`);

    } else if (
      Object.keys(percentuais).length ||
      Object.keys(absolutos).length
    ) {
      return {
        sucesso: false,
        mensagem: "Diferencial informado sem leucócitos totais."
      };
    }

    // Bioquímica reconhecida nesta versão
    const ordemRestante = [
      "Cr", "Ur", "Na", "K", "Cl", "CaT",
      "CaI", "P", "Mg", "Glic", "PCR",
      "FA", "Tacro", "Lact", "Fe", "CTFF",
      "CT", "LDL", "HDL", "TG"
    ];

    for (const nome of ordemRestante) {
      if (exames[nome]) {
        resultado.push(`${nome} ${exames[nome]}`);
      }
    }

    if (!resultado.length) {
      return {
        sucesso: false,
        mensagem: "Nenhum exame reconhecido."
      };
    }

    return {
      sucesso: true,
      resultado: resultado.join(" | ")
    };
  }
};

window.EXAMES_NEFRO = EXAMES_NEFRO;
