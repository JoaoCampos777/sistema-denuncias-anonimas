const STATUS = [
  "Denúncia recebida",
  "Em análise",
  "Encaminhada",
  "Concluída"
];

const STORAGE_KEY = "denunciasAnonimas";

const formDenuncia = document.querySelector("#formDenuncia");
const formConsulta = document.querySelector("#formConsulta");
const resultadoProtocolo = document.querySelector("#resultadoProtocolo");
const resultadoStatus = document.querySelector("#resultadoStatus");
const categoriaSelect = document.querySelector("#categoria");

function carregarDenuncias() {
  const dados = localStorage.getItem(STORAGE_KEY);
  return dados ? JSON.parse(dados) : [];
}

function salvarDenuncias(denuncias) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(denuncias));
}

function gerarProtocolo() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  const aleatorio = Math.floor(100000 + Math.random() * 900000);

  return `DA-${ano}${mes}${dia}-${aleatorio}`;
}

function formatarData(dataISO) {
  return new Date(dataISO).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function listarArquivos(inputFile) {
  return Array.from(inputFile.files).map((arquivo) => ({
    nome: arquivo.name,
    tipo: arquivo.type || "Tipo não identificado",
    tamanho: arquivo.size
  }));
}

function mostrarProtocolo(denuncia) {
  resultadoProtocolo.classList.remove("oculto");
  resultadoProtocolo.innerHTML = `
    <h3>Denúncia registrada com sucesso!</h3>
    <p>Guarde o número abaixo para acompanhar o status:</p>
    <p class="protocolo">${denuncia.protocolo}</p>
    <p>Status atual: <strong>${denuncia.status}</strong></p>
    <p><small>Registro criado em ${formatarData(denuncia.criadoEm)}.</small></p>
  `;
}

function montarEtapas(statusAtual) {
  const indiceAtual = STATUS.indexOf(statusAtual);

  return STATUS.map((status, index) => {
    const classe = index <= indiceAtual ? "etapa ativa" : "etapa";
    return `<div class="${classe}">${status}</div>`;
  }).join("");
}

function consultarProtocolo(protocolo) {
  const denuncias = carregarDenuncias();
  return denuncias.find((denuncia) => denuncia.protocolo === protocolo.toUpperCase());
}

function renderizarStatus(denuncia) {
  const arquivos = denuncia.evidencias.length
    ? denuncia.evidencias.map((arquivo) => `<li>${arquivo.nome}</li>`).join("")
    : "<li>Nenhuma evidência anexada</li>";

  resultadoStatus.innerHTML = `
    <div class="status-card">
      <h3>Protocolo ${denuncia.protocolo}</h3>
      <p><strong>Status atual:</strong> ${denuncia.status}</p>
      <p><strong>Categoria:</strong> ${denuncia.categoria}</p>
      <p><strong>Localização:</strong> ${denuncia.rua}, ${denuncia.bairro}</p>
      <p><strong>Ponto de referência:</strong> ${denuncia.referencia}</p>
      <p><strong>Criado em:</strong> ${formatarData(denuncia.criadoEm)}</p>
      <p><strong>Evidências simuladas:</strong></p>
      <ul>${arquivos}</ul>
      <div class="status-etapas">${montarEtapas(denuncia.status)}</div>
      <button class="botao" id="btnAvancarStatus" type="button">Simular avanço de status</button>
    </div>
  `;

  document.querySelector("#btnAvancarStatus").addEventListener("click", () => {
    avancarStatus(denuncia.protocolo);
  });
}

function avancarStatus(protocolo) {
  const denuncias = carregarDenuncias();
  const indice = denuncias.findIndex((denuncia) => denuncia.protocolo === protocolo);

  if (indice === -1) return;

  const statusAtual = denuncias[indice].status;
  const proximoIndice = Math.min(STATUS.indexOf(statusAtual) + 1, STATUS.length - 1);

  denuncias[indice].status = STATUS[proximoIndice];
  denuncias[indice].atualizadoEm = new Date().toISOString();

  salvarDenuncias(denuncias);
  renderizarStatus(denuncias[indice]);
}

document.querySelectorAll("[data-categoria]").forEach((botaoCategoria) => {
  botaoCategoria.addEventListener("click", () => {
    categoriaSelect.value = botaoCategoria.dataset.categoria;
    document.querySelector("#denunciar").scrollIntoView({ behavior: "smooth" });
  });
});

formDenuncia.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const denuncia = {
    protocolo: gerarProtocolo(),
    categoria: categoriaSelect.value,
    bairro: document.querySelector("#bairro").value.trim(),
    rua: document.querySelector("#rua").value.trim(),
    referencia: document.querySelector("#referencia").value.trim(),
    descricao: document.querySelector("#descricao").value.trim(),
    evidencias: listarArquivos(document.querySelector("#evidencias")),
    status: STATUS[0],
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString()
  };

  const denuncias = carregarDenuncias();
  denuncias.push(denuncia);
  salvarDenuncias(denuncias);

  mostrarProtocolo(denuncia);
  formDenuncia.reset();
});

formConsulta.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const protocoloDigitado = document.querySelector("#protocoloConsulta").value.trim();
  const denuncia = consultarProtocolo(protocoloDigitado);

  if (!denuncia) {
    resultadoStatus.innerHTML = `
      <div class="status-card">
        <h3>Protocolo não encontrado</h3>
        <p>Verifique se o número foi digitado corretamente.</p>
      </div>
    `;
    return;
  }

  renderizarStatus(denuncia);
});