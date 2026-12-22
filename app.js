import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// LOGIN
const modal = document.getElementById('loginModal');
const message = document.getElementById('authMessage');
const botaoEntrar = document.getElementById('openLogin');

const botaoSair = document.createElement('button');
botaoSair.id = 'sairConta';
botaoSair.textContent = 'Sair da conta';
botaoSair.hidden = true;

document.querySelector('#loginModal .dialog').appendChild(botaoSair);

async function atualizarEstadoLogin() {
  const { data: { session } } = await supabase.auth.getSession();

  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
}

botaoEntrar?.addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();

  const form = document.getElementById('authForm');
  const titulo = document.querySelector('#loginModal .dialog h2');
  const dica = document.querySelector('.hint');

  modal.classList.add('show');

  if (session) {
    form.hidden = true;
    dica.hidden = true;
    titulo.textContent = 'Minha conta';
    message.textContent = 'Conectado como: ' + (session.user.email || 'usuário GitHub');
    botaoSair.hidden = false;
  } else {
    form.hidden = false;
    dica.hidden = false;
    titulo.textContent = 'Acessar a RCPV 7 Rising';
    botaoSair.hidden = true;
  }
});

botaoSair.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    message.textContent = error.message;
    return;
  }

  location.reload();
});

document.getElementById('closeLogin')?.addEventListener('click', () => {
  modal.classList.remove('show');
});

async function auth(mode) {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  message.textContent = 'Conectando...';

  const result = mode === 'signup'
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });

  message.textContent = result.error
    ? result.error.message
    : mode === 'signup'
      ? 'Cadastro enviado. Confira seu e-mail.'
      : 'Login realizado!';

  if (!result.error && mode === 'signin') {
    atualizarEstadoLogin();
  }
}

document.getElementById('authForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  await auth('signin');
});

document.getElementById('signUp').addEventListener('click', () => auth('signup'));

document.getElementById('githubLogin').addEventListener('click', async () => {
  message.textContent = 'Conectando ao GitHub...';

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: {
      redirectTo: 'https://rcpv7.github.io/RCPV7-RISING/'
    }
  });

  if (error) message.textContent = error.message;
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
});

atualizarEstadoLogin();

// PERFIL DO JOGADOR
const perfilModal = document.getElementById('perfilDireto');
const fotoInput = document.getElementById('fotoPerfil');
const preview = document.getElementById('avatarPreview');
const mensagem = document.getElementById('mensagemPerfil');

const campos = {
  nome: document.getElementById('nomePerfil'),
  apelido: document.getElementById('apelidoPerfil'),
  equipe: document.getElementById('equipePerfil'),
  bio: document.getElementById('bioPerfil')
};

let imagemPerfil = '';
let avatarEscolhido = 'personalizado';
const avatarPadrao = { pele:'#e8b995', cabelo:'degrade', corCabelo:'#171717', sobrancelha:'normal', barba:'nenhuma', blusa:'#e43e42', corCamisa:'#e43e42', detalhe:'lisa', numero:'7', nomeCamisa:'RISING', short:'#202a35', meiao:'#f4f4ed', chuteira:'#171717', olhos:'#29201c', corpo:'atletico', acessorio:'nenhum' };
let avatarConfig = {...avatarPadrao};
const avatarCampos = { pele:'avPele', cabelo:'avCabelo', corCabelo:'avCorCabelo', sobrancelha:'avSobrancelha', barba:'avBarba', corCamisa:'avCorCamisa', detalhe:'avDetalhe', numero:'avNumero', nomeCamisa:'avNomeCamisa', short:'avShort', meiao:'avMeiao', chuteira:'avChuteira', acessorio:'avAcessorio', olhos:'avOlhos', corpo:'avCorpo' };
const obter = id => document.getElementById(id);
let usuarioAtual = null;

function chaveFoto() {
  return usuarioAtual ? 'rcpv7_foto_' + usuarioAtual.id : '';
}

let avatarView = 'frente';
const avatarExtraIds = ['avOlhos','avCorCamisa','avDetalhe','avNumero','avNomeCamisa','avMeiao','avChuteira','avCorpo'];
const avatarExtraDefaults = { olhos:'#29201c', corCamisa:'#e33e43', detalhe:'lisa', numero:'7', nomeCamisa:'RISING', meiao:'#f4f4ed', chuteira:'#171717', corpo:'atletico' };
const avatarAllDefaults = {...avatarPadrao,...avatarExtraDefaults};
avatarConfig = {...avatarAllDefaults,...avatarConfig};
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function desenharAvatar() {
  if (!preview) return;
  const c = avatarConfig, back = avatarView === 'costas';
  const skin = c.pele || '#d9a17d';
  const hair = c.corCabelo || '#171717';
  const shirt = c.corCamisa || c.blusa || '#e33e43';
  const shorts = c.short || '#202a35';
  const socks = c.meiao || '#f4f4ed';
  const boots = c.chuteira || '#171717';
  const eyes = c.olhos || '#29201c';
  const num = esc(c.numero || '7');
  const name = esc((c.nomeCamisa || 'RISING').toUpperCase().slice(0,12));
  const bodyWidth = c.corpo === 'forte' ? 1.09 : c.corpo === 'magro' ? .92 : 1;
  const heightScale = c.corpo === 'alto' ? 1.035 : 1;
  const hairBack = c.cabelo === 'careca' ? '' :
    c.cabelo === 'cacheado' || c.cabelo === 'crespo'
    ? '<path d="M116 112 Q103 75 120 57 Q119 31 143 43 Q158 17 177 40 Q205 24 214 58 Q232 78 204 117 L195 78 Q160 56 126 80Z" fill="' + hair + '"/>'
    : c.cabelo === 'moicano'
    ? '<path d="M121 112 Q119 71 140 61 Q144 18 162 23 Q181 14 187 62 Q207 69 199 112 L190 82 Q160 65 130 84Z" fill="' + hair + '"/>'
    : c.cabelo === 'longo'
    ? '<path d="M113 111 Q105 48 160 39 Q215 48 207 111 L220 205 L198 210 L194 83 Q160 60 126 83 L122 210 L100 205Z" fill="' + hair + '"/>'
    : '<path d="M113 111 Q105 47 160 39 Q215 47 207 111 L194 83 Q160 61 126 83Z" fill="' + hair + '"/>';
  let beard = '';
  if (!back) {
    if (c.barba === 'sombra') beard = '<path d="M119 132 Q160 158 201 132 L192 165 Q160 181 128 165Z" fill="' + hair + '" opacity=".35"/>';
    if (c.barba === 'bigode') beard = '<path d="M139 126 Q150 117 160 126 Q171 117 181 126 Q176 139 160 135 Q144 139 139 126Z" fill="' + hair + '"/>';
    if (c.barba === 'cavanhaque') beard = '<path d="M139 126 Q150 117 160 126 Q171 117 181 126 Q176 139 160 135 Q144 139 139 126Z M143 143 Q160 153 177 143 L171 170 Q160 179 149 170Z" fill="' + hair + '"/>';
    if (['barba-curta','barba-cheia','barba-longa'].includes(c.barba)) beard = '<path d="M116 120 Q124 153 143 158 Q160 168 177 158 Q196 151 204 120 L198 157 Q185 184 160 187 Q135 184 122 157Z" fill="' + hair + '"/>' + (c.barba === 'barba-longa' ? '<path d="M130 158 Q160 181 190 158 L180 198 Q160 216 140 198Z" fill="' + hair + '"/>' : '');
  }
  const pattern = c.detalhe === 'listras'
    ? '<path d="M127 203 L141 198 L151 376 L136 376Z M209 203 L195 198 L185 376 L200 376Z" fill="#fff" opacity=".2"/>'
    : c.detalhe === 'faixa' ? '<path d="M157 190 H173 L178 376 H152Z" fill="#fff" opacity=".23"/>'
    : c.detalhe === 'diagonal' ? '<path d="M91 230 L112 201 L239 344 L218 365Z" fill="#fff" opacity=".2"/>'
    : c.detalhe === 'mangas' ? '<path d="M76 226 L116 192 L133 224 L94 252Z M244 226 L204 192 L187 224 L226 252Z" fill="#fff" opacity=".32"/>'
    : '';
  const accessories = c.acessorio === 'corrente'
    ? '<path d="M137 187 Q160 225 183 187" fill="none" stroke="#e8c66d" stroke-width="4"/>'
    : c.acessorio === 'brinco' ? '<circle cx="207" cy="126" r="5" fill="#e8c66d"/>'
    : c.acessorio === 'munhequeira' ? '<path d="M51 337 L79 344 M241 344 L269 337" stroke="#f3f1e8" stroke-width="12"/>'
    : c.acessorio === 'faixa' ? '<path d="M113 68 Q160 45 207 68" stroke="#e33e43" stroke-width="10" fill="none"/>'
    : c.acessorio === 'tatuagem' ? '<g fill="none" stroke="#26332b" stroke-width="4"><path d="M245 274 l-13 14 13 14 -13 14 13 14"/></g>'
    : c.acessorio === 'oculos' ? '<g fill="none" stroke="#171717" stroke-width="5"><rect x="121" y="105" width="31" height="21" rx="7"/><rect x="168" y="105" width="31" height="21" rx="7"/><path d="M152 112 H168"/></g>' : '';
  const face = back
    ? '<ellipse cx="160" cy="112" rx="48" ry="59" fill="url(#skin)"/>'
    : '<ellipse cx="160" cy="112" rx="48" ry="59" fill="url(#skin)"/><path d="M128 115 Q141 108 151 115 M169 115 Q180 108 192 115" fill="none" stroke="' + hair + '" stroke-width="' + (c.sobrancelha === 'grossa' ? 6 : c.sobrancelha === 'fina' ? 2 : 4) + '" stroke-linecap="round"/><ellipse cx="142" cy="128" rx="4.5" ry="5.5" fill="' + eyes + '"/><ellipse cx="178" cy="128" rx="4.5" ry="5.5" fill="' + eyes + '"/><circle cx="143" cy="126" r="1.5" fill="#fff"/><circle cx="179" cy="126" r="1.5" fill="#fff"/><path d="M160 130 L154 148 Q160 152 166 148" fill="none" stroke="#9a624d" stroke-width="2.5" stroke-linecap="round"/><path d="M149 162 Q160 168 171 162" fill="none" stroke="#82483f" stroke-width="2.8" stroke-linecap="round"/>' + beard;
  const torso = '<path d="M133 174 L111 188 L83 211 L58 316 L82 328 L112 245 L111 401 Q160 416 209 401 L208 245 L238 328 L262 316 L237 211 L209 188 L187 174Z" fill="url(#jersey)" stroke="#111" stroke-opacity=".35" stroke-width="2"/>' + pattern +
    '<path d="M137 177 Q160 202 183 177" fill="none" stroke="#e9eee8" stroke-width="7" opacity=".85"/><path d="M112 245 L127 257 M208 245 L193 257" stroke="#fff" stroke-opacity=".2" stroke-width="3"/><path d="M112 400 Q160 410 208 400" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3"/>';
  const arms = '<path d="M88 215 Q72 252 62 303 L48 351 Q45 369 59 373 Q73 375 81 355 L105 291 L124 238Z M232 215 Q248 252 258 303 L272 351 Q275 369 261 373 Q247 375 239 355 L215 291 L196 238Z" fill="url(#skin)" stroke="#000" stroke-opacity=".13" stroke-width="2"/><path d="M48 351 Q65 358 81 351 L77 378 Q62 385 47 374Z M239 351 Q255 358 272 351 L273 374 Q258 385 243 378Z" fill="url(#skin)"/>';
  const shortsSvg = '<path d="M111 398 Q160 410 209 398 L218 467 L170 473 L160 446 L150 473 L102 467Z" fill="url(#shorts)" stroke="#090d0a" stroke-opacity=".5" stroke-width="2"/><path d="M160 414 L160 450" stroke="#fff" stroke-opacity=".2" stroke-width="2"/>';
  const legs = '<path d="M106 463 L151 467 L146 565 L108 565Z M169 467 L214 463 L212 565 L174 565Z" fill="url(#skin)"/><path d="M108 518 L146 518 L144 564 L108 564Z M174 518 L212 518 L212 564 L174 564Z" fill="' + socks + '"/><path d="M105 555 Q126 550 146 559 L152 581 L96 587 Q91 575 105 555Z M174 559 Q194 550 215 555 L224 587 L168 581Z" fill="' + boots + '"/><path d="M100 579 Q125 586 150 578 M170 578 Q195 586 220 579" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>';
  const jerseyText = back
    ? '<text x="160" y="270" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" letter-spacing="2" fill="#fff">' + name + '</text><text x="160" y="350" text-anchor="middle" font-family="Arial" font-weight="900" font-size="58" fill="#fff">' + num + '</text>'
    : '<text x="160" y="318" text-anchor="middle" font-family="Arial" font-weight="900" font-size="49" fill="#fff" stroke="#000" stroke-opacity=".16" stroke-width="1">' + num + '</text><text x="160" y="340" text-anchor="middle" font-family="Arial" font-weight="800" font-size="8" letter-spacing="2" fill="#fff" opacity=".9">RCPV 7 RISING</text>';
  const defs = '<defs><linearGradient id="jersey" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".24"/><stop offset=".4" stop-color="' + shirt + '"/><stop offset="1" stop-color="#080b09" stop-opacity=".3"/></linearGradient><linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="' + skin + '"/><stop offset="1" stop-color="#58372b" stop-opacity=".22"/></linearGradient><linearGradient id="shorts" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="' + shorts + '"/></linearGradient><filter id="softShadow" x="-40%" y="-30%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter></defs>';
  const view = '<ellipse cx="160" cy="594" rx="77" ry="9" fill="#000" opacity=".38" filter="url(#softShadow)"/><g transform="translate(0 1) scale(' + bodyWidth + ' 1)">' + legs + arms + '<path d="M145 158 H175 V190 H145Z" fill="url(#skin)"/>' + torso + shortsSvg + face + hairBack + jerseyText + accessories + '</g>';
  preview.innerHTML = '<svg viewBox="0 0 320 610" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Avatar de jogador em ' + (back ? 'vista traseira' : 'vista frontal') + '" xmlns="http://www.w3.org/2000/svg">' + defs + '<path d="M160 18 V590" stroke="#fff" opacity=".025" stroke-width="1"/>' + '<g transform="translate(0 0) scale(1 ' + heightScale + ')">' + view + '</g></svg>';
}
function mostrarImagem() {
  if (!preview) return;
  if (imagemPerfil) {
    preview.innerHTML = '';
    const img = document.createElement('img');
    img.src = imagemPerfil;
    img.alt = 'Foto do jogador';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:12px';
    preview.appendChild(img);
  } else {
    desenharAvatar();
  }
}
function preencherControlesAvatar() {
  Object.entries(avatarCampos).forEach(([chave,id]) => {
    const campo = obter(id);
    if (campo) campo.value = avatarConfig[chave] ?? avatarAllDefaults[chave] ?? '';
  });
}
Object.entries(avatarCampos).forEach(([chave,id]) => {
  obter(id)?.addEventListener('change', campo => {
    avatarConfig[chave] = campo.target.value;
    imagemPerfil = '';
    mostrarImagem();
  });
});
['verFrente','verCostas'].forEach(id => obter(id)?.addEventListener('click', () => { avatarView = id === 'verFrente' ? 'frente' : 'costas'; obter('verFrente')?.classList.toggle('view-active', avatarView === 'frente'); obter('verCostas')?.classList.toggle('view-active', avatarView === 'costas'); imagemPerfil = ''; mostrarImagem(); }));
async function carregarPerfil() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    mensagem.textContent = 'Entre na sua conta para acessar seu perfil.';
    return false;
  }

  usuarioAtual = user;

  const perfil = user.user_metadata || {};

  campos.nome.value = perfil.rcpv_nome || '';
  campos.apelido.value = perfil.rcpv_apelido || '';
  campos.equipe.value = perfil.rcpv_equipe || '';
  campos.bio.value = perfil.rcpv_bio || '';

  avatarEscolhido = perfil.rcpv_avatar || 'personalizado';
  avatarConfig = {...avatarAllDefaults, ...(perfil.rcpv_avatar_config || {})};
  preencherControlesAvatar();
  avatarView = 'frente';

  try {
    imagemPerfil = localStorage.getItem(chaveFoto()) || '';
  } catch (erro) {
    imagemPerfil = '';
  }

  mostrarImagem();
  mensagem.textContent = '';

  return true;
}

window.abrirPerfilRCPV = async function() {
  const { data: { session }, error: erroSessao } = await supabase.auth.getSession();
  if (erroSessao) throw erroSessao;
  if (!session?.user) {
    if (modal) modal.classList.add('show');
    if (message) message.textContent = 'Faça login para acessar seu perfil.';
    return;
  }
  const carregou = await carregarPerfil();
  if (!carregou) {
    if (modal) modal.classList.add('show');
    if (message) message.textContent = 'Sua sessão expirou. Entre novamente para acessar seu perfil.';
    return;
  }
  if (!perfilModal) throw new Error('Janela do perfil não encontrada.');
  if (modoEscolha) modoEscolha.hidden = false;
  if (areaPersonalizacao) areaPersonalizacao.hidden = true;
  perfilModal.classList.add('show');
  perfilModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('perfil-aberto');
};

// Delegação do clique: mantém o botão funcional mesmo após atualizações da interface.
document.addEventListener('click', async event => {
  const botaoPerfil = event.target.closest('#abrirMeuPerfil');
  if (!botaoPerfil) return;
  event.preventDefault();
  botaoPerfil.disabled = true;
  try {
    await window.abrirPerfilRCPV();
  } catch (erro) {
    console.error('Falha ao abrir perfil:', erro);
    if (mensagem) mensagem.textContent = 'Não foi possível abrir o perfil. Atualize a página e tente novamente.';
    if (modal) {
      modal.classList.add('show');
      if (message) message.textContent = 'Entre novamente na sua conta para acessar seu perfil.';
    }
  } finally {
    botaoPerfil.disabled = false;
  }
});

document.getElementById('fecharPerfil')?.addEventListener('click', () => {
  perfilModal.classList.remove('show');
  perfilModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('perfil-aberto');
});
perfilModal?.addEventListener('click', event => {
  if (event.target === perfilModal) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && perfilModal?.classList.contains('show')) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});


const modoEscolha = obter('modoEscolha');
const areaPersonalizacao = obter('areaPersonalizacao');
obter('escolherAvatar')?.addEventListener('click', () => {
  imagemPerfil = '';
  if (modoEscolha) modoEscolha.hidden = true;
  if (areaPersonalizacao) areaPersonalizacao.hidden = false;
  const editor = obter('avatarEditor');
  if (editor) editor.hidden = false;
  mostrarImagem();
});
obter('escolherFoto')?.addEventListener('click', () => {
  if (modoEscolha) modoEscolha.hidden = true;
  if (areaPersonalizacao) areaPersonalizacao.hidden = false;
  const editor = obter('avatarEditor');
  if (editor) editor.hidden = true;
  fotoInput?.click();
});

document.querySelectorAll('.avatarChoice').forEach(botao => {
  botao.addEventListener('click', () => {
    imagemPerfil = '';
    avatarEscolhido = botao.textContent.trim();
    mostrarImagem();
  });
});


// EDITOR DE ENQUADRAMENTO DA FOTO
let cropImage = null, cropScale = 1, cropX = 0, cropY = 0, cropDragging = false, cropLastX = 0, cropLastY = 0;
const cropModal = obter('cropModal'), cropCanvas = obter('cropCanvas'), cropCtx = cropCanvas?.getContext('2d');
function desenharCrop(){
 if(!cropImage || !cropCtx) return;
 const w=cropCanvas.width,h=cropCanvas.height;
 const base=Math.max(w/cropImage.naturalWidth,h/cropImage.naturalHeight);
 const scale=base*cropScale, dw=cropImage.naturalWidth*scale, dh=cropImage.naturalHeight*scale;
 cropX=Math.min(0,Math.max(w-dw,cropX)); cropY=Math.min(0,Math.max(h-dh,cropY));
 cropCtx.clearRect(0,0,w,h); cropCtx.fillStyle='#080d0a'; cropCtx.fillRect(0,0,w,h);
 cropCtx.drawImage(cropImage,cropX,cropY,dw,dh);
}
function abrirEditorCrop(file){
 const url=URL.createObjectURL(file), img=new Image();
 img.onload=()=>{cropImage=img;cropScale=1;const base=Math.max(cropCanvas.width/img.naturalWidth,cropCanvas.height/img.naturalHeight);cropX=(cropCanvas.width-img.naturalWidth*base)/2;cropY=(cropCanvas.height-img.naturalHeight*base)/2;obter('cropZoom').value='1';desenharCrop();cropModal.classList.add('show');URL.revokeObjectURL(url);};
 img.onerror=()=>{mensagem.textContent='Não foi possível abrir essa imagem.';URL.revokeObjectURL(url);};
 img.src=url;
}
fotoInput?.addEventListener('change',()=>{
 const file=fotoInput.files?.[0]; if(!file)return;
 if(!file.type.startsWith('image/')){mensagem.textContent='Escolha uma imagem JPG, PNG ou WEBP.';fotoInput.value='';return;}
 if(file.size>12*1024*1024){mensagem.textContent='A foto deve ter no máximo 12 MB.';fotoInput.value='';return;}
 abrirEditorCrop(file);
});
obter('cropZoom')?.addEventListener('input',e=>{const old=cropScale;cropScale=Number(e.target.value);const ratio=cropScale/old;cropX=cropCanvas.width/2-(cropCanvas.width/2-cropX)*ratio;cropY=cropCanvas.height/2-(cropCanvas.height/2-cropY)*ratio;desenharCrop();});
cropCanvas?.addEventListener('pointerdown',e=>{cropDragging=true;cropLastX=e.clientX;cropLastY=e.clientY;cropCanvas.setPointerCapture(e.pointerId);});
cropCanvas?.addEventListener('pointermove',e=>{if(!cropDragging)return;const r=cropCanvas.getBoundingClientRect();cropX+=(e.clientX-cropLastX)*cropCanvas.width/r.width;cropY+=(e.clientY-cropLastY)*cropCanvas.height/r.height;cropLastX=e.clientX;cropLastY=e.clientY;desenharCrop();});
['pointerup','pointercancel'].forEach(type=>cropCanvas?.addEventListener(type,()=>cropDragging=false));
obter('cropReset')?.addEventListener('click',()=>{if(!cropImage)return;cropScale=1;obter('cropZoom').value='1';const base=Math.max(cropCanvas.width/cropImage.naturalWidth,cropCanvas.height/cropImage.naturalHeight);cropX=(cropCanvas.width-cropImage.naturalWidth*base)/2;cropY=(cropCanvas.height-cropImage.naturalHeight*base)/2;desenharCrop();});
obter('cropCancel')?.addEventListener('click',()=>{cropModal.classList.remove('show');fotoInput.value='';});
obter('cropConfirm')?.addEventListener('click',()=>{if(!cropCanvas)return;imagemPerfil=cropCanvas.toDataURL('image/jpeg',.88);mostrarImagem();cropModal.classList.remove('show');mensagem.textContent='Enquadramento aplicado! Toque em Salvar perfil para guardar.';});

// SALVAR PERFIL NA CONTA
document.getElementById('salvarPerfil')?.addEventListener('click', async () => {
  mensagem.textContent = 'Salvando perfil...';

  const { data: { user }, error: erroUsuario } = await supabase.auth.getUser();

  if (erroUsuario || !user) {
    mensagem.textContent = 'Você precisa entrar na sua conta.';
    return;
  }

  const perfil = {
    rcpv_nome: campos.nome.value.trim(),
    rcpv_apelido: campos.apelido.value.trim(),
    rcpv_equipe: campos.equipe.value.trim(),
    rcpv_bio: campos.bio.value.trim(),
    rcpv_avatar: 'personalizado',
    rcpv_avatar_config: avatarConfig,
    rcpv_perfil_iniciado: true
  };

  const { error } = await supabase.auth.updateUser({
    data: perfil
  });

  if (error) {
    mensagem.textContent = 'Erro ao salvar: ' + error.message;
    return;
  }

  try {
    if (imagemPerfil) {
      localStorage.setItem('rcpv7_foto_' + user.id, imagemPerfil);
    } else {
      localStorage.removeItem('rcpv7_foto_' + user.id);
    }
  } catch (erro) {
    mensagem.textContent =
      'Dados salvos, mas não foi possível guardar a foto neste aparelho.';
    return;
  }

  mensagem.textContent = 'Perfil salvo com sucesso!';
});

mostrarImagem();
