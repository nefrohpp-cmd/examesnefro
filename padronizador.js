
/*
 EXAMES NEFRO
 VERSÃO 3.0
 PADRONIZAÇÃO COMPLETA DE EXAMES LABORATORIAIS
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

  formatar(valor) {
    if (valor === undefined || valor === null) return "";
    return String(valor)
      .trim()
      .replace(/,\s*0$/, "")
      .replace(/\bmenor que\s*/i, "< ")
      .replace(/\s+/g, " ");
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
    "glicose": "Glic",
    "pcr": "PCR",
    "proteina c reativa": "PCR",
    "fosfatase alcalina": "FA",
    "tacrolimus": "Tacro",
    "lactato": "Lact",

    "gasometria": "Gaso",
    "ferro": "Fe",
    "capacidade de fixacao do ferro": "CTFF",
    "capacidade total de fixacao do ferro": "CTFF",
    "colesterol total": "CT",
    "ldl": "LDL",
    "hdl": "HDL",
    "triglicerideos": "TG",
    "acido urico": "AU",
    "albumina": "Alb",
    "proteinas totais": "PT",
    "tgo": "TGO",
    "ast": "TGO",
    "tgp": "TGP",
    "alt": "TGP",
    "ggt": "GGT",
    "bilirrubina total": "BT",
    "bilirrubina direta": "BD",
    "bilirrubina indireta": "BI",
    "tsh": "TSH",
    "t4 livre": "T4L",
    "vitamina d": "VitD",
    "vitamina b12": "B12",
    "amilase": "Amil",
    "lipase": "Lip",
    "dhl": "DHL",
    "ck": "CK",
    "cpk": "CK"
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

  ordemBioquimica: [
    "Cr", "Ur", "Na", "K", "Cl", "CaT",
    "CaI", "P", "Mg", "Glic", "PCR",
    "FA", "Tacro", "Lact", "AU", "Alb",
    "PT", "TGO", "TGP", "GGT", "BT",
    "BD", "BI", "TSH", "T4L", "VitD",
    "B12", "Amil", "Lip", "DHL", "CK",
    "CT", "LDL", "HDL", "TG"
  ],

  processar(texto) {

    const linhas = texto
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    const exames = {};
    const percentuais = {};
    const absolutos = {};
    const gaso = {};
    const urina = {};
    const urina24 = {};
    const coag = {};
    const pendentes = [];

    const desconhecidos = [];
    const erros = [];

    const guardar = (obj, chave, valor, linha) => {
      if (obj[chave] !== undefined) {
        erros.push(linha);
      } else {
        obj[chave] = this.formatar(valor);
      }
    };

    for (const linha of linhas) {

      const separador = linha.match(
        /^(.+?)\s*[:=]\s*(.+)$/
      );

      if (!separador) {
        erros.push(linha);
        continue;
      }

      const original = separador[1].trim();
      const nome = this.normalizarNome(original);
      const valor = this.formatar(separador[2]);

      if (!valor) {
        erros.push(linha);
        continue;
      }

      // Exames em andamento
      if (
        /em andamento|pendente|aguardando resultado/.test(nome)
      ) {
        pendentes.push(
          original + " " + valor
        );
        continue;
      }

      // Ignorar índices hematimétricos não solicitados
      if (["vcm", "hcm", "chcm", "rdw"].includes(nome)) {
        continue;
      }

      // Hemograma: valores absolutos
      const absoluto = nome.match(
        /^(.*?)\s+(?:absoluto|absolutos)$/
      );

      if (absoluto) {
        const chave = this.diferencial[absoluto[1]];

        if (chave) {
          guardar(absolutos, chave, valor, linha);
          continue;
        }
      }

      // Hemograma: diferencial percentual
      if (this.diferencial[nome]) {
        const chave = this.diferencial[nome];

        guardar(
          percentuais,
          chave,
          valor.replace(/\s*%$/, ""),
          linha
        );
        continue;
      }

      // Gasometria
      const gasoAliases = {
        "ph": "pH",
        "ph gasometria": "pH",
        "hco3": "HCO3",
        "bicarbonato": "HCO3",
        "bicarbonato gasometria": "HCO3",
        "pco2": "pCO2",
        "pco2 gasometria": "pCO2",
        "po2": "pO2",
        "po2 gasometria": "pO2",
        "be": "BE",
        "excesso de bases": "BE",
        "sat": "Sat",
        "saturacao": "Sat",
        "saturacao de oxigenio": "Sat"
      };

      if (gasoAliases[nome]) {
        guardar(
          gaso,
          gasoAliases[nome],
          valor,
          linha
        );
        continue;
      }

      // Coagulação
      if (["rni", "inr"].includes(nome)) {
        guardar(coag, "RNI", valor, linha);
        continue;
      }

      if (
        ["ttpa", "tempo de tromboplastina parcial ativada"].includes(nome)
      ) {
        guardar(coag, "TTPA", valor, linha);
        continue;
      }

      if (nome.includes("tempo paciente")) {
        guardar(coag, "paciente", valor, linha);
        continue;
      }

      if (nome.includes("tempo controle")) {
        guardar(coag, "controle", valor, linha);
        continue;
      }

      // Urina de 24 horas
      const eh24h =
        /24\s*h|24h|24 horas/.test(nome);

      if (eh24h) {

        const nomeLimpo = nome
          .replace(/24\s*h|24h|24 horas/g, "")
          .trim();

        const mapa24 = {
          "volume": "VT",
          "volume total": "VT",
          "volume urinario": "VT",
          "creatinina": "CrU",
          "acido urico": "AUU",
          "calcio": "CaU",
          "proteina": "PtnU",
          "proteinuria": "PtnU",
          "microalbuminuria": "Microalb"
        };

        const chave = mapa24[nomeLimpo];

        if (chave) {
          guardar(urina24, chave, valor, linha);
          continue;
        }

        desconhecidos.push(`${original} ${valor}`);
        continue;
      }

      // Urina de amostra isolada
      const mapaUrina = {
        "densidade": "Dens",
        "densidade urinaria": "Dens",
        "ph urinario": "pH",
        "ph urina": "pH",
        "proteina urinaria": "Ptn",
        "proteina na urina": "Ptn",
        "proteinas urina": "Ptn",
        "hemacias urinarias": "Hm",
        "hemacias na urina": "Hm",
        "leucocitos urinarios": "Leuco",
        "leucocitos na urina": "Leuco",
        "celulas": "Cel",
        "celulas urinarias": "Cel",
        "bacterioscopia": "BACAU",
        "bacau": "BACAU",
        "urocultura": "UC",
        "uc": "UC",
        "microalbuminuria": "Microalb",
        "microalbumina": "Microalb",
        "relacao albumina creatinina": "Microalb",
        "proteina urina": "P",
        "creatinina urina": "CrU",
        "creatinina urinaria": "CrU",
        "acido urico urinario": "AUU",
        "calcio urinario": "CaU",
        "sodio urinario": "NaU",
        "potassio urinario": "KU",
        "cloro urinario": "ClU",
        "fosforo urinario": "PU"
      };

      if (mapaUrina[nome]) {
        guardar(
          urina,
          mapaUrina[nome],
          valor,
          linha
        );
        continue;
      }

      // Relação proteína/creatinina
      if (
        ["relacao proteina creatinina", "p c", "p/c"].includes(nome)
      ) {
        guardar(urina, "PC", valor, linha);
        continue;
      }

      // Exames séricos conhecidos
      const abreviacao = this.aliases[nome];

      if (abreviacao) {
        guardar(exames, abreviacao, valor, linha);
        continue;
      }

      // Preservar exames desconhecidos
      desconhecidos.push(`${original} ${valor}`);
    }

    // Montagem do resultado
    const resultado = [];

    // 1. HEMOGRAMA
    ["Hb", "Ht"].forEach(nome => {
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

    if (exames.Plaq) {
      resultado.push(`Plaq ${exames.Plaq}`);
    }

    // 2. BIOQUÍMICA
    for (const nome of this.ordemBioquimica) {
      if (exames[nome]) {
        resultado.push(`${nome} ${exames[nome]}`);
      }
    }

    // 3. GASOMETRIA
    if (Object.keys(gaso).length) {

      if (gaso.pH !== undefined || gaso.HCO3 !== undefined) {

        const principal = [
          gaso.pH ?? "",
          gaso.HCO3 ?? ""
        ].join("/");

        const complementos = [];

        ["pCO2", "pO2", "BE", "Sat"].forEach(nome => {
          if (gaso[nome] !== undefined) {
            complementos.push(`${nome} ${gaso[nome]}`);
          }
        });

        resultado.push(
          `Gaso ${principal}` +
          (complementos.length
            ? ` (${complementos.join("; ")})`
            : "")
        );
      }
    }

    // 4. COAGULAÇÃO
    if (coag.RNI !== undefined) {
      resultado.push(`RNI ${coag.RNI}`);
    }

    if (coag.TTPA !== undefined) {

      let valor = coag.TTPA;

      if (
        coag.paciente !== undefined &&
        coag.controle !== undefined
      ) {
        const p = parseFloat(
          coag.paciente.replace(",", ".")
        );

        const c = parseFloat(
          coag.controle.replace(",", ".")
        );

        if (Number.isFinite(p) && Number.isFinite(c) && c !== 0) {
          const relacao = (p / c).toFixed(2).replace(".", ",");
          valor = `${coag.paciente}/${coag.controle} = ${relacao}`;
        }
      }

      resultado.push(`TTPA ${valor}`);
    }

    // 5. FERRO E IST
    if (exames.Fe) {
      resultado.push(`Fe ${exames.Fe}`);
    }

    if (exames.CTFF) {
      resultado.push(`CTFF ${exames.CTFF}`);
    }

    if (exames.Fe && exames.CTFF) {

      const fe = parseFloat(exames.Fe.replace(",", "."));
      const ctff = parseFloat(exames.CTFF.replace(",", "."));

      if (
        Number.isFinite(fe) &&
        Number.isFinite(ctff) &&
        ctff !== 0
      ) {
        const ist = (fe * 100 / ctff)
          .toFixed(1)
          .replace(".", ",");

        resultado.push(`IST ${ist}%`);
      }
    }

    // 6. URINA DE AMOSTRA ISOLADA
    const urinaItens = [];

    const ordemUrina = [
      "Dens", "pH", "Ptn", "Hm", "Leuco", "Cel"
    ];

    for (const nome of ordemUrina) {
      if (urina[nome] !== undefined) {
        urinaItens.push(`${nome} ${urina[nome]}`);
      }
    }

    if (urinaItens.length) {
      resultado.push(`Urina: PU ${urinaItens.join("; ")}`);
    }

    // Bacterioscopia
    if (urina.BACAU !== undefined) {

      const valor = this.normalizarNome(urina.BACAU);

      if (
        ["negativo", "neg", "normal", "ausente"].includes(valor)
      ) {
        resultado.push("BACAU NEG");
      } else {
        resultado.push(`BACAU ${urina.BACAU}`);
      }
    }

    // Urocultura
    if (urina.UC !== undefined) {

      const valor = this.normalizarNome(urina.UC);

      if (
        ["negativo", "neg", "sem crescimento"].includes(valor)
      ) {
        resultado.push("UC NEG");
      } else if (
        ["pendente", "em andamento"].includes(valor)
      ) {
        resultado.push("URC em andamento");
      } else {
        resultado.push(`UC ${urina.UC}`);
      }
    }

    if (urina.Microalb !== undefined) {
      resultado.push(`Microalb ${urina.Microalb}`);
    }

    if (urina.PC !== undefined) {
      resultado.push(`P/C=${urina.PC}`);
    }

    // Eletrólitos urinários: preservar unidades
    ["AUU", "CaU", "NaU", "KU", "ClU", "PU", "CrU"]
      .forEach(nome => {

        if (urina[nome] !== undefined) {
          resultado.push(`${nome} ${urina[nome]}`);
        }
      });

    // 7. URINA DE 24 HORAS
    if (Object.keys(urina24).length) {

      const itens24 = [];

      if (urina24.VT !== undefined) {
        itens24.push(`VT ${urina24.VT}`);
      }

      [
        "AUU", "CaU", "PtnU", "Microalb", "CrU"
      ].forEach(nome => {

        if (urina24[nome] !== undefined) {
          itens24.push(`${nome} ${urina24[nome]}`);
        }
      });

      if (itens24.length) {
        resultado.push(`Urina24h: ${itens24.join(" | ")}`);
      }
    }

    // 8. EXAMES DESCONHECIDOS
    resultado.push(...desconhecidos);

    // 9. EXAMES EM ANDAMENTO SEMPRE NO FINAL
    if (pendentes.length) {
      resultado.push(pendentes.join("; "));
    }

    if (!resultado.length) {
      return {
        sucesso: false,
        mensagem: "Nenhum exame reconhecido ou informado."
      };
    }

    return {
      sucesso: true,
      resultado: resultado.join(" | ")
    };
  }
};

window.EXAMES_NEFRO = EXAMES_NEFRO;
