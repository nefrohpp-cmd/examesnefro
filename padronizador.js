
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>EXAMES NEFRO</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 20px;
  background: #f3f5f8;
  font-family: Arial, sans-serif;
  color: #263445;
}

.container {
  max-width: 850px;
  margin: 30px auto;
  background: white;
  padding: 25px;
  border-radius: 14px;
  box-shadow: 0 3px 15px rgba(0,0,0,.08);
}

h1 {
  text-align: center;
  color: #174a70;
  margin-bottom: 5px;
}

.subtitulo {
  text-align: center;
  color: #718096;
  margin-bottom: 25px;
}

label {
  display: block;
  font-weight: bold;
  margin: 18px 0 8px;
}

textarea {
  width: 100%;
  min-height: 240px;
  padding: 14px;
  border: 1px solid #ccd5df;
  border-radius: 8px;
  font-size: 15px;
  resize: vertical;
  font-family: Arial, sans-serif;
}

button {
  width: 100%;
  padding: 15px;
  border: none;
  border-radius: 8px;
  background: #17618e;
  color: white;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  margin-top: 15px;
}

button:hover {
  background: #10476b;
}

.resultado {
  background: #f0f6fa;
  padding: 15px;
  border-radius: 8px;
  min-height: 65px;
  line-height: 1.7;
  overflow-wrap: anywhere;
  white-space: normal;
}

.copiar {
  background: #27834d;
}

.erro {
  color: #b42318;
  font-weight: bold;
}

.status {
  font-size: 12px;
  text-align: center;
  color: #718096;
  margin-top: 20px;
}
</style>
</head>

<body>

<div class="container">

<h1>EXAMES NEFRO</h1>
<p class="subtitulo">Padronização de exames laboratoriais</p>

<label for="entrada">Cole os resultados dos exames:</label>

<textarea id="entrada"
placeholder="Hemoglobina: 10,6
Hematocrito: 29,7
Plaquetas: 322000
Leucocitos: 8150
Creatinina: 1,2
Ureia: 40"></textarea>

<button onclick="executar()">PADRONIZAR EXAMES</button>

<label>Resultado padronizado:</label>

<div id="resultado" class="resultado">
O resultado aparecerá aqui.
</div>

<button class="copiar" onclick="copiarResultado()">
COPIAR RESULTADO
</button>

<p id="mensagem" class="status">EXAMES NEFRO v3.1</p>

</div>

<script>

const EXAMES_NEFRO = {

normalizar(nome) {
  return nome.normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .toLowerCase()
    .replace(/[_-]/g," ")
    .replace(/\s+/g," ")
    .trim();
},

formatar(valor) {
  return String(valor)
    .trim()
    .replace(/,\s*0$/, "")
    .replace(/menor que\s*/i,"< ")
    .replace(/\s+/g," ");
},

aliases: {
  "hemoglobina":"Hb",
  "hb":"Hb",
  "hematocrito":"Ht",
  "ht":"Ht",
  "plaquetas":"Plaq",
  "plaq":"Plaq",
  "leucocitos":"Leuco",
  "leucocitos totais":"Leuco",
  "leuco":"Leuco",
  "creatinina":"Cr",
  "ureia":"Ur",
  "sodio":"Na",
  "potassio":"K",
  "cloro":"Cl",
  "calcio total":"CaT",
  "calcio ionizado":"CaI",
  "fosforo":"P",
  "magnesio":"Mg",
  "glicemia":"Glic",
  "glicose":"Glic",
  "pcr":"PCR",
  "fosfatase alcalina":"FA",
  "tacrolimus":"Tacro",
  "lactato":"Lact",
  "ferro":"Fe",
  "capacidade de fixacao do ferro":"CTFF",
  "colesterol total":"CT",
  "ldl":"LDL",
  "hdl":"HDL",
  "triglicerideos":"TG",
  "acido urico":"AU",
  "albumina":"Alb",
  "tgo":"TGO",
  "tgp":"TGP",
  "ggt":"GGT"
},

diferencial: {
  "segmentado":"Seg",
  "segmentados":"Seg",
  "neutrofilos":"Seg",
  "neutrofilos segmentados":"Seg",
  "linfocitos":"Linf",
  "linfocito":"Linf",
  "monocitos":"Mono",
  "eosinofilos":"Eos",
  "basofilos":"Baso",
  "bastoes":"Bast",
  "bastao":"Bast"
},

processar(texto) {

const linhas = texto.split(/\r?\n/).filter(x=>x.trim());

const exames = {};
const percentual = {};
const absoluto = {};
const gaso = {};
const coag = {};
const urina = {};
const desconhecidos = [];
const pendentes = [];
const erros = [];

function guardar(obj,chave,valor,linha) {
  if(obj[chave] !== undefined) {
    erros.push(linha);
  } else {
    obj[chave] = this.formatar(valor);
  }
}

for(const linha of linhas) {

  const partes = linha.match(/^(.+?)\s*[:=]\s*(.+)$/);

  if(!partes) {
    erros.push(linha);
    continue;
  }

  const original = partes[1].trim();
  const nome = this.normalizar(original);
  const valor = this.formatar(partes[2]);

  if(["vcm","hcm","chcm","rdw"].includes(nome)) continue;

  if(/em andamento|pendente/.test(nome)) {
    pendentes.push(original+" "+valor);
    continue;
  }

  const abs = nome.match(/^(.*?)\s+(absoluto|absolutos)$/);

  if(abs && this.diferencial[abs[1]]) {
    guardar.call(this,absoluto,this.diferencial[abs[1]],valor,linha);
    continue;
  }

  if(this.diferencial[nome]) {
    guardar.call(this,percentual,this.diferencial[nome],valor.replace(/\s*%$/,""),linha);
    continue;
  }

  const gasoMap = {
    "ph":"pH",
    "hco3":"HCO3",
    "bicarbonato":"HCO3",
    "pco2":"pCO2",
    "po2":"pO2",
    "be":"BE",
    "sat":"Sat",
    "saturacao":"Sat"
  };

  if(gasoMap[nome]) {
    guardar.call(this,gaso,gasoMap[nome],valor,linha);
    continue;
  }

  if(["rni","inr"].includes(nome)) {
    guardar.call(this,coag,"RNI",valor,linha);
    continue;
  }

  if(nome==="ttpa") {
    guardar.call(this,coag,"TTPA",valor,linha);
    continue;
  }

  const mapaUrina = {
    "densidade":"Dens",
    "densidade urinaria":"Dens",
    "ph urinario":"pH",
    "proteina urinaria":"Ptn",
    "hemacias urinarias":"Hm",
    "leucocitos urinarios":"Leuco",
    "celulas urinarias":"Cel",
    "bacterioscopia":"BACAU",
    "bacau":"BACAU",
    "urocultura":"UC",
    "microalbuminuria":"Microalb",
    "creatinina urinaria":"CrU",
    "creatinina urina":"CrU",
    "calcio urinario":"CaU",
    "acido urico urinario":"AUU"
  };

  if(mapaUrina[nome]) {
    guardar.call(this,urina,mapaUrina[nome],valor,linha);
    continue;
  }

  const abreviacao = this.aliases[nome];

  if(abreviacao) {
    guardar.call(this,exames,abreviacao,valor,linha);
    continue;
  }

  desconhecidos.push(original+" "+valor);
}

if(erros.length) {
  return {
    sucesso:false,
    mensagem:"Exames duplicados ou linhas não reconhecidas.",
    pendentes:erros
  };
}

const saida=[];

// HEMOGRAMA
["Hb","Ht"].forEach(n=>{
  if(exames[n]) saida.push(n+" "+exames[n]);
});

if(exames.Leuco) {
  const ordem=["Seg","Linf","Mono","Eos","Baso","Bast"];
  const celulas=[];

  ordem.forEach(n=>{
    if(percentual[n]!==undefined) {
      let item=n+" "+percentual[n];
      if(absoluto[n]!==undefined) item+=" - "+absoluto[n];
      celulas.push(item);
    }
  });

  saida.push("Leuco "+exames.Leuco+
    (celulas.length?" ("+celulas.join("; ")+")":""));
}

if(exames.Plaq) saida.push("Plaq "+exames.Plaq);

// BIOQUÍMICA
const ordem=[
  "Cr","Ur","Na","K","Cl","CaT","CaI","P","Mg",
  "Glic","PCR","FA","Tacro","Lact","AU","Alb",
  "TGO","TGP","GGT","CT","LDL","HDL","TG"
];

ordem.forEach(n=>{
  if(exames[n]) saida.push(n+" "+exames[n]);
});

// GASOMETRIA
if(Object.keys(gaso).length) {
  const principal=(gaso.pH||"")+"/"+(gaso.HCO3||"");
  const complementos=[];

  ["pCO2","pO2","BE","Sat"].forEach(n=>{
    if(gaso[n]!==undefined) complementos.push(n+" "+gaso[n]);
  });

  saida.push("Gaso "+principal+
    (complementos.length?" ("+complementos.join("; ")+")":""));
}

// COAGULAÇÃO
if(coag.RNI) saida.push("RNI "+coag.RNI);
if(coag.TTPA) saida.push("TTPA "+coag.TTPA);

// FERRO
if(exames.Fe) saida.push("Fe "+exames.Fe);
if(exames.CTFF) saida.push("CTFF "+exames.CTFF);

if(exames.Fe && exames.CTFF) {
  const fe=parseFloat(exames.Fe.replace(",","."));
  const ct=parseFloat(exames.CTFF.replace(",","."));
  if(Number.isFinite(fe)&&Number.isFinite(ct)&&ct!==0) {
    saida.push("IST "+(fe*100/ct).toFixed(1).replace(".",",")+"%");
  }
}

// URINA
const itens=[];
["Dens","pH","Ptn","Hm","Leuco","Cel"].forEach(n=>{
  if(urina[n]!==undefined) itens.push(n+" "+urina[n]);
});

if(itens.length) saida.push("Urina: PU "+itens.join("; "));

if(urina.BACAU) {
  saida.push(this.normalizar(urina.BACAU)==="negativo"?"BACAU NEG":"BACAU "+urina.BACAU);
}

if(urina.UC) {
  saida.push("UC "+urina.UC);
}

if(urina.Microalb) saida.push("Microalb "+urina.Microalb);

["AUU","CaU","CrU"].forEach(n=>{
  if(urina[n]) saida.push(n+" "+urina[n]);
});

saida.push(...desconhecidos);
if(pendentes.length) saida.push(pendentes.join("; "));

if(!saida.length) {
  return {sucesso:false,mensagem:"Nenhum exame encontrado."};
}

return {sucesso:true,resultado:saida.join(" | ")};

}

};

function executar() {

  const entrada=document.getElementById("entrada").value;
  const resultado=document.getElementById("resultado");
  const mensagem=document.getElementById("mensagem");

  if(!entrada.trim()) {
    resultado.textContent="Cole os exames primeiro.";
    return;
  }

  const resposta=EXAMES_NEFRO.processar(entrada);

  if(!resposta.sucesso) {
    resultado.textContent=resposta.mensagem+
      (resposta.pendentes?"\n"+resposta.pendentes.join("\n"):"");
    resultado.className="resultado erro";
    mensagem.textContent="Verifique os exames informados.";
    return;
  }

  resultado.textContent=resposta.resultado;
  resultado.className="resultado";
  mensagem.textContent="Exames processados.";
}

function copiarResultado() {

  const texto=document.getElementById("resultado").textContent;

  if(!texto || texto==="O resultado aparecerá aqui.") return;

  navigator.clipboard.writeText(texto)
    .then(()=>{
      document.getElementById("mensagem").textContent="Resultado copiado!";
    })
    .catch(()=>{
      document.getElementById("mensagem").textContent="Não foi possível copiar automaticamente.";
    });
}

window.EXAMES_NEFRO=EXAMES_NEFRO;

</script>
</body>
</html>
