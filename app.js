let editId = null;
let editRow = null;

const form = document.getElementById("entryForm");
const tableBody = document.querySelector("#tableEntries tbody");
const msg = document.getElementById("msg");
const cards = document.getElementById("cards");

const navEntries = document.getElementById("navEntries");
const navReports = document.getElementById("navReports");
const viewEntries = document.getElementById("viewEntries");
const viewReports = document.getElementById("viewReports");

const fieldData = document.getElementById("field_data");
const fieldTipo = document.getElementById("field_tipo");
const fieldForma = document.getElementById("field_forma");
const fieldValor = document.getElementById("field_valor");
const fieldDescricao = document.getElementById("field_descricao");

const saveBtn = document.getElementById("saveBtn");
const clearBtn = document.getElementById("clearBtn");
const btnExport = document.getElementById("btnExport");
const btnReset = document.getElementById("btnReset");
const btnImport = document.getElementById("btnImport");
const fileImport = document.getElementById("fileImport");

const reportDate = document.getElementById("reportDate");
const dailySummary = document.getElementById("dailySummary");
const dailyTableBody = document.querySelector("#dailyTable tbody");

// ===================== FUNÇÕES DE DADOS =====================
function getData() {
  return JSON.parse(localStorage.getItem("lancamentos") || "[]");
}

function saveData(data) {
  localStorage.setItem("lancamentos", JSON.stringify(data));
}

function showMsg(text) {
  msg.textContent = text;
  msg.classList.remove("hidden");
  setTimeout(()=>msg.classList.add("hidden"),2000);
}

function formatDateBR(dataISO) {
  if (!dataISO) return "";
  const [yyyy, mm, dd] = dataISO.split("-");
  return `${dd}-${mm}-${yyyy}`;
}

// ===================== CRUD =====================
function addOrUpdateEntry() {
  const dataISO = fieldData.value;
  const tipo = fieldTipo.value;
  const forma = fieldForma.value;
  const valor = parseFloat(fieldValor.value||0);
  const descricao = fieldDescricao.value.trim();
  if(!dataISO||!valor){ alert("Preencha data e valor"); return; }
  const dados = getData();

  if(editId){
    const index = dados.findIndex(d=>d.id===editId);
    if(index!==-1){ dados[index]={id:editId,data:dataISO,tipo,forma,valor,descricao}; saveData(dados); showMsg("✏️ Atualizado!"); }
    editId=null; if(editRow)editRow.classList.remove("editing"); editRow=null; saveBtn.textContent="Salvar";
  } else {
    dados.push({id:Date.now(),data:dataISO,tipo,forma,valor,descricao}); saveData(dados); showMsg("✔️ Salvo!");
  }
  form.reset(); renderTudo();
}

function editEntry(id,row){
  const item=getData().find(d=>d.id===id);
  if(!item)return;
  if(editRow)editRow.classList.remove("editing");
  fieldData.value=item.data;
  fieldTipo.value=item.tipo;
  fieldForma.value=item.forma;
  fieldValor.value=item.valor;
  fieldDescricao.value=item.descricao;
  editId=id; editRow=row; row.classList.add("editing"); saveBtn.textContent="Atualizar";
}

function deleteEntry(id){
  if(!confirm("Excluir este lançamento?"))return;
  const dados=getData().filter(d=>d.id!==id);
  saveData(dados); renderTudo();
}

function renderTable(){
  const dados=getData().sort((a,b)=>new Date(a.data)-new Date(b.data));
  tableBody.innerHTML="";
  dados.forEach(item=>{
    const tr=document.createElement("tr"); tr.className="border-b hover:bg-gray-50";
    tr.innerHTML=`<td class="p-2">${formatDateBR(item.data)}</td>
      <td class="p-2">${item.tipo}</td>
      <td class="p-2">${item.forma}</td>
      <td class="p-2 text-right">${item.valor.toFixed(2)}</td>
      <td class="p-2">${item.descricao||""}</td>
      <td class="p-2 text-center">
        <button class="edit-btn hover:underline mr-1">✏️</button>
        <button class="delete-btn hover:underline">🗑️</button>
      </td>`;
    tr.querySelector(".edit-btn").addEventListener("click",()=>editEntry(item.id,tr));
    tr.querySelector(".delete-btn").addEventListener("click",()=>deleteEntry(item.id));
    tableBody.appendChild(tr);
  });
}

// ===================== CARDS =====================
function renderCards(){
  const dados=getData();
  const receitas=dados.filter(d=>d.tipo==="Receita").reduce((s,d)=>s+d.valor,0);
  const despesas=dados.filter(d=>d.tipo==="Despesa").reduce((s,d)=>s+d.valor,0);
  const saldo=receitas-despesas;
  const pix=dados.filter(d=>d.forma==="PIX").reduce((s,d)=>s+d.valor,0);

  const infos=[
    {titulo:"Receitas",valor:receitas,cor:"text-green-600"},
    {titulo:"Despesas",valor:despesas,cor:"text-red-600"},
    {titulo:"Saldo",valor:saldo,cor:saldo>=0?"text-blue-600":"text-red-600"},
    {titulo:"PIX",valor:pix,cor:"text-purple-600"}
  ];

  cards.innerHTML=infos.map(i=>`
    <div class="bg-white rounded shadow p-4">
      <h4 class="text-sm text-gray-500">${i.titulo}</h4>
      <p class="text-2xl font-bold ${i.cor}">R$ ${i.valor.toFixed(2)}</p>
    </div>`).join("");
}

// ===================== RELATÓRIO DIÁRIO =====================
function getSaldoAnterior(dataISO){
  const dados=getData().filter(d=>d.data<dataISO);
  const receitas=dados.filter(d=>d.tipo==="Receita").reduce((s,d)=>s+d.valor,0);
  const despesas=dados.filter(d=>d.tipo==="Despesa").reduce((s,d)=>s+d.valor,0);
  return receitas-despesas;
}

function renderDailyReport(){
  const dataISO=reportDate.value;
  if(!dataISO)return;
  const dados=getData().filter(d=>d.data===dataISO);
  const saldoAnterior=getSaldoAnterior(dataISO);

  const receitasTON=dados.filter(d=>d.tipo==="Receita"&&d.forma==="Ton").reduce((s,d)=>s+d.valor,0);
  const receitasPIX=dados.filter(d=>d.tipo==="Receita"&&d.forma==="PIX").reduce((s,d)=>s+d.valor,0);
  const receitasDinheiro=dados.filter(d=>d.tipo==="Receita"&&d.forma==="Dinheiro").reduce((s,d)=>s+d.valor,0);
  const totalVendas=receitasTON+receitasPIX+receitasDinheiro;

  const despesasPIX=dados.filter(d=>d.tipo==="Despesa"&&d.forma==="PIX").reduce((s,d)=>s+d.valor,0);
  const despesasCaixa=dados.filter(d=>d.tipo==="Despesa"&&d.forma==="Caixa").reduce((s,d)=>s+d.valor,0);
  const despesasCartao=dados.filter(d=>d.tipo==="Despesa"&&d.forma==="Cartão").reduce((s,d)=>s+d.valor,0);

  const entradaDinheiro=dados.filter(d=>d.tipo==="Receita"&&d.forma==="Dinheiro").reduce((s,d)=>s+d.valor,0);
  const saidaDinheiro=dados.filter(d=>d.tipo==="Despesa"&&d.forma==="Dinheiro").reduce((s,d)=>s+d.valor,0);

  dailySummary.innerHTML=`
    <div class="mb-2"><strong>Data:</strong> ${formatDateBR(dataISO)}</div>
    <div class="mb-2"><strong>Saldo anterior:</strong> <span class="text-blue-600 font-bold">R$ ${saldoAnterior.toFixed(2)}</span></div>
    <div class="mb-2"><strong>Receitas:</strong></div>
    <ul class="ml-4 text-green-700 font-semibold">
      <li>💰 Ton: R$ ${receitasTON.toFixed(2)}</li>
      <li>💰 PIX: R$ ${receitasPIX.toFixed(2)}</li>
      <li>💰 Dinheiro: R$ ${receitasDinheiro.toFixed(2)}</li>
      <li class="text-green-900 font-bold">Total de vendas: R$ ${totalVendas.toFixed(2)}</li>
    </ul>
    <div class="mt-2 mb-2"><strong>Despesas:</strong></div>
    <ul class="ml-4 text-red-600 font-semibold">
      <li>💸 PIX: R$ ${despesasPIX.toFixed(2)}</li>
      <li>💸 Caixa: R$ ${despesasCaixa.toFixed(2)}</li>
      <li>💸 Cartão: R$ ${despesasCartao.toFixed(2)}</li>
    </ul>
    <div class="mt-2 mb-2"><strong>Entradas / Saídas:</strong></div>
    <ul class="ml-4 text-gray-800 font-semibold">
      <li>💵 Entrada Dinheiro: R$ ${entradaDinheiro.toFixed(2)}</li>
      <li>💵 Saída Dinheiro: R$ ${saidaDinheiro.toFixed(2)}</li>
    </ul>
  `;

  dailyTableBody.innerHTML="";
  dados.forEach(d=>{
    const tr=document.createElement("tr");
    const valorClass=d.tipo==="Receita"?"text-green-700 font-semibold":"text-red-600 font-semibold";
    tr.innerHTML=`<td class="p-2">${d.tipo}</td>
      <td class="p-2">${d.forma}</td>
      <td class="p-2 text-right ${valorClass}">R$ ${d.valor.toFixed(2)}</td>
      <td class="p-2">${d.descricao||""}</td>`;
    dailyTableBody.appendChild(tr);
  });
}

// ===================== NAVEGAÇÃO =====================
navEntries.addEventListener("click",()=>{viewEntries.classList.remove("hidden"); viewReports.classList.add("hidden");});
navReports.addEventListener("click",()=>{viewEntries.classList.add("hidden"); viewReports.classList.remove("hidden");});

// ===================== EVENTOS =====================
saveBtn.addEventListener("click", addOrUpdateEntry);
clearBtn.addEventListener("click",()=>{form.reset(); if(editRow)editRow.classList.remove("editing"); editId=null; editRow=null; saveBtn.textContent="Salvar";});
reportDate.addEventListener("change", renderDailyReport);

// ===================== RENDERIZAÇÃO =====================
function renderTudo(){ renderTable(); renderCards(); renderDailyReport(); }
renderTudo();
