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
let avatarSvg = '';
let avatarStudioState = null;
const svgDataUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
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
  const skin = c.pele || '#d9a17d', hair = c.corCabelo || '#171717';
  const shirt = c.corCamisa || c.blusa || '#e33e43', shorts = c.short || '#202a35';
  const socks = c.meiao || '#f4f4ed', boots = c.chuteira || '#171717';
  const num = esc(c.numero || '7'), name = esc((c.nomeCamisa || 'RISING').toUpperCase().slice(0,12));
  const wide = c.corpo === 'forte' ? 1.08 : c.corpo === 'magro' ? .94 : 1;
  const hairShape = c.cabelo === 'careca' ? '' : (c.cabelo === 'cacheado' || c.cabelo === 'crespo')
    ? '<path d="M116 116 Q104 76 122 53 Q137 27 160 42 Q186 23 204 52 Q222 80 204 119 L193 83 Q160 61 128 84Z" fill="'+hair+'"/><g fill="'+hair+'"><circle cx="122" cy="62" r="10"/><circle cx="140" cy="46" r="10"/><circle cx="162" cy="40" r="10"/><circle cx="184" cy="43" r="10"/><circle cx="202" cy="59" r="10"/></g>'
    : c.cabelo === 'moicano' ? '<path d="M120 116 Q117 75 139 60 L151 24 Q161 10 171 25 L185 61 Q205 72 200 116 L188 83 Q160 65 131 84Z" fill="'+hair+'"/>'
    : c.cabelo === 'longo' ? '<path d="M112 116 Q103 51 143 38 Q183 24 207 60 Q218 86 207 124 L216 218 L194 222 L190 90 Q160 62 130 90 L126 222 L102 218Z" fill="'+hair+'"/>'
    : '<path d="M114 116 Q105 55 143 39 Q182 24 205 57 Q218 82 207 116 L194 84 Q160 61 128 85Z" fill="'+hair+'"/>';
  let beard = '';
  if (!back && c.barba === 'sombra') beard = '<path d="M119 134 Q160 159 201 134 L193 168 Q160 184 127 168Z" fill="'+hair+'" opacity=".32"/>';
  if (!back && c.barba === 'bigode') beard = '<path d="M139 132 Q150 121 160 131 Q170 121 181 132 Q175 145 160 139 Q145 145 139 132Z" fill="'+hair+'"/>';
  if (!back && c.barba === 'cavanhaque') beard = '<path d="M139 132 Q150 121 160 131 Q170 121 181 132 Q175 145 160 139 Q145 145 139 132Z M143 148 Q160 160 177 148 L171 177 Q160 188 149 177Z" fill="'+hair+'"/>';
  if (!back && ['barba-curta','barba-cheia','barba-longa'].includes(c.barba)) beard = '<path d="M115 126 Q120 164 142 174 Q160 183 178 174 Q200 163 205 126 L198 164 Q185 194 160 197 Q135 194 122 164Z" fill="'+hair+'"/>' + (c.barba === 'barba-longa' ? '<path d="M130 169 Q160 190 190 169 L180 207 Q160 224 140 207Z" fill="'+hair+'"/>' : '');
  const face = back ? '<path d="M113 83 Q160 48 207 83 L199 151 Q190 178 160 184 Q130 178 121 151Z" fill="url(#skin)"/>' :
    '<path d="M114 88 Q119 57 160 55 Q201 57 206 88 L198 145 Q190 176 160 184 Q130 176 122 145Z" fill="url(#skin)" stroke="#59392d" stroke-opacity=".25" stroke-width="2"/><path d="M129 119 Q141 112 152 119 M168 119 Q179 112 191 119" fill="none" stroke="'+hair+'" stroke-width="'+(c.sobrancelha === 'grossa' ? 6 : c.sobrancelha === 'fina' ? 2 : 4)+'" stroke-linecap="round"/><ellipse cx="142" cy="134" rx="4.5" ry="5.5" fill="'+(c.olhos || '#29201c')+'"/><ellipse cx="178" cy="134" rx="4.5" ry="5.5" fill="'+(c.olhos || '#29201c')+'"/><path d="M160 137 L154 153 Q160 157 166 153 M149 168 Q160 174 171 168" fill="none" stroke="#82483f" stroke-width="2.5" stroke-linecap="round"/>' + beard;
  const jersey = '<path d="M137 188 L112 201 L88 224 L69 286 L104 301 L124 257 L119 408 Q160 420 201 408 L196 257 L216 301 L251 286 L232 224 L208 201 L183 188 Q160 209 137 188Z" fill="url(#jersey)" stroke="#101811" stroke-width="3"/><path d="M137 190 Q160 218 183 190" fill="none" stroke="#fff" stroke-width="7" opacity=".8"/>' +
    (c.detalhe === 'listras' ? '<path d="M132 207 L146 204 L153 390 L139 390Z M214 207 L200 204 L193 390 L207 390Z" fill="#fff" opacity=".2"/>' : c.detalhe === 'faixa' ? '<path d="M153 200 H174 L181 389 H149Z" fill="#fff" opacity=".22"/>' : c.detalhe === 'diagonal' ? '<path d="M91 236 L112 207 L239 350 L217 371Z" fill="#fff" opacity=".2"/>' : '');
  const arms = '<path d="M92 222 Q76 258 67 307 L54 355 Q50 375 66 381 Q82 384 90 362 L116 291 L132 238Z M228 222 Q244 258 253 307 L266 355 Q270 375 254 381 Q238 384 230 362 L204 291 L188 238Z" fill="url(#skin)" stroke="#34231d" stroke-opacity=".2" stroke-width="2"/><path d="M54 353 Q72 360 90 353 L86 380 Q70 389 54 377Z M266 353 Q248 360 230 353 L234 380 Q250 389 266 377Z" fill="url(#skin)"/>';
  const lower = '<path d="M119 406 Q160 420 201 406 L216 478 L171 484 L160 453 L149 484 L104 478Z" fill="url(#shorts)" stroke="#101811" stroke-width="3"/><path d="M108 477 L151 481 L146 552 L110 552Z M169 481 L212 477 L210 552 L174 552Z" fill="url(#skin)"/><path d="M110 520 L146 520 L144 555 L109 555Z M174 520 L210 520 L211 555 L174 555Z" fill="'+socks+'"/><path d="M106 548 Q126 542 147 552 L153 575 L96 581 Q91 566 106 548Z M173 552 Q194 542 214 548 L224 581 L167 575Z" fill="'+boots+'"/>';
  const jerseyText = back ? '<text x="160" y="277" text-anchor="middle" font-size="15" font-weight="900" fill="#fff">'+name+'</text><text x="160" y="356" text-anchor="middle" font-size="58" font-weight="900" fill="#fff">'+num+'</text>' : '<text x="160" y="326" text-anchor="middle" font-size="49" font-weight="900" fill="#fff">'+num+'</text><text x="160" y="350" text-anchor="middle" font-size="8" letter-spacing="2" font-weight="800" fill="#fff">RCPV 7 RISING</text>';
  const defs = '<defs><linearGradient id="jersey" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".25"/><stop offset=".4" stop-color="'+(c.corCamisa || '#e33e43')+'"/><stop offset="1" stop-color="#080b09" stop-opacity=".3"/></linearGradient><linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="'+(c.pele || '#d9a17d')+'"/><stop offset="1" stop-color="#58372b" stop-opacity=".2"/></linearGradient><linearGradient id="shorts"><stop stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="'+shorts+'"/></linearGradient></defs>';
  const jewelry = c.acessorio === 'corrente' ? '<path d="M135 194 Q160 231 185 194" fill="none" stroke="#e6c46c" stroke-width="4"/>' : c.acessorio === 'brinco' ? '<circle cx="211" cy="130" r="5" fill="#e6c46c"/>' : c.acessorio === 'oculos' ? '<g fill="none" stroke="#171717" stroke-width="5"><rect x="121" y="111" width="31" height="21" rx="7"/><rect x="168" y="111" width="31" height="21" rx="7"/><path d="M152 118 H168"/></g>' : '';
  preview.innerHTML = '<svg viewBox="0 0 320 600" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Avatar de jogador" xmlns="http://www.w3.org/2000/svg">'+defs+'<ellipse cx="160" cy="584" rx="72" ry="8" fill="#000" opacity=".35"/><g transform="translate('+(160-160*wide)+' 0) scale('+wide+' 1)">'+lower+arms+'<path d="M143 170 H177 V204 H143Z" fill="url(#skin)"/>'+jersey+ '<path d="M114 88 Q119 57 160 55 Q201 57 206 88 L198 145 Q190 176 160 184 Q130 176 122 145Z" fill="url(#skin)" opacity="0"/>'+face+hairShape+jerseyText+jewelry+'</g></svg>';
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
  avatarSvg = perfil.rcpv_avatar_svg || '';
  avatarStudioState = perfil.rcpv_avatar_state || null;
  preencherControlesAvatar();
  avatarView = 'frente';

  try {
    imagemPerfil = avatarSvg ? svgDataUrl(avatarSvg) : (localStorage.getItem(chaveFoto()) || '');
  } catch (erro) {
    imagemPerfil = '';
  }

  mostrarImagem();
  enviarEstadoAvatar();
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

const avatarMakerFrame = obter('avatarMakerFrame');
function enviarEstadoAvatar() {
  if (!avatarMakerFrame?.contentWindow) return;
  avatarMakerFrame.contentWindow.postMessage({type:'rcpv-load-avatar',state:avatarStudioState},location.origin);
}
avatarMakerFrame?.addEventListener('load', enviarEstadoAvatar);
window.addEventListener('message', event => {
  if(event.origin!==location.origin || event.source!==avatarMakerFrame?.contentWindow) return;
  if(event.data?.type!=='rcpv-avatar-selected' || typeof event.data.svg!=='string') return;
  avatarSvg=event.data.svg;
  avatarStudioState=event.data.state||null;
  imagemPerfil=svgDataUrl(avatarSvg);
  mostrarImagem();
  if(mensagem) mensagem.textContent='Avatar aplicado! Agora toque em Salvar perfil para guardar na sua conta.';
});

obter('escolherAvatar')?.addEventListener('click', () => {
  imagemPerfil = avatarSvg ? svgDataUrl(avatarSvg) : '';
  if (modoEscolha) modoEscolha.hidden = true;
  if (areaPersonalizacao) areaPersonalizacao.hidden = false;
  const editor = obter('avatarEditor');
  if (editor) editor.hidden = false;
  enviarEstadoAvatar();
  mostrarImagem();
});
obter('escolherFoto')?.addEventListener('click', () => {
  avatarSvg = '';
  avatarStudioState = null;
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
    rcpv_avatar_svg: avatarSvg || null,
    rcpv_avatar_state: avatarStudioState,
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
    if (avatarSvg) {
      localStorage.removeItem('rcpv7_foto_' + user.id);
    } else if (imagemPerfil) {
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
