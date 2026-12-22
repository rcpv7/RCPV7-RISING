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
 if(!preview) return;
 const c=avatarConfig, back=avatarView==='costas';
 const skin=c.pele||'#d99b72', hair=c.corCabelo||'#171717', shirt=c.corCamisa||c.blusa||'#e33e43', shorts=c.short||'#202a35', socks=c.meiao||'#f4f4ed', boots=c.chuteira||'#171717', eyes=c.olhos||'#29201c';
 const broad=c.corpo==='forte'?1.12:c.corpo==='magro'?.86:1;
 const shoulder=49*broad, waist=34*broad;
 let hairShape='';
 if(c.cabelo!=='careca') {
  const shapes={degrade:'<path d="M68 82 Q70 34 120 32 Q170 34 172 82 L160 75 Q150 55 120 58 Q90 55 80 78Z"/>',social:'<path d="M68 82 Q68 34 120 32 Q171 34 172 82 L160 65 Q130 75 95 58Z"/>',curto:'<path d="M68 82 Q70 39 120 34 Q170 39 172 82 L160 70 L80 70Z"/>',cacheado:'<path d="M67 82 Q60 34 85 43 Q86 18 108 35 Q125 12 140 36 Q165 22 174 58 L172 83Z"/>',crespo:'<path d="M66 82 Q55 29 83 39 Q87 20 105 34 Q125 12 143 34 Q169 25 175 63 L172 82Z"/>',moicano:'<path d="M78 79 Q78 45 92 43 Q100 4 120 20 Q141 3 148 46 Q163 51 162 80Z"/>',longo:'<path d="M67 82 Q68 32 120 30 Q173 32 173 82 L180 150 L160 160 L157 78 Q120 54 83 78 L80 160 L60 150Z"/>'};
  hairShape=shapes[c.cabelo]||shapes.curto;
 }
 const beard=c.barba||'nenhuma';
 let beardSvg='';
 if(beard==='sombra') beardSvg='<path d="M83 111 Q120 145 157 111 L151 132 Q120 151 89 132Z" opacity=".48"/>';
 if(beard==='bigode') beardSvg='<path d="M98 104 Q108 98 120 105 Q132 98 142 104 Q137 116 120 112 Q103 116 98 104Z"/>';
 if(beard==='cavanhaque') beardSvg='<path d="M101 108 Q120 115 139 108 L134 133 Q120 145 106 133Z"/><path d="M98 103 Q108 98 120 104 Q132 98 142 103 Q136 112 120 110 Q104 112 98 103Z"/>';
 if(beard==='barba-curta'||beard==='barba-cheia'||beard==='barba-longa') beardSvg='<path d="M81 101 Q90 116 99 119 Q120 134 141 119 Q151 115 159 101 L154 133 Q145 154 120 158 Q95 154 86 133Z"/>'+(beard==='barba-longa'?'<path d="M91 129 Q120 158 149 129 L140 170 Q120 188 100 170Z"/>':'');
 const num=esc(c.numero||'7'), name=esc((c.nomeCamisa||'RISING').toUpperCase().slice(0,12));
 const shirtPattern=c.detalhe==='listras'?'<path d="M93 153 V285 H108 V151Z M132 151 V285 H147 V153Z" fill="#ffffff" opacity=".22"/>':c.detalhe==='faixa'?'<path d="M108 145 H132 V290 H108Z" fill="#ffffff" opacity=".25"/>':c.detalhe==='diagonal'?'<path d="M65 175 L82 150 L176 263 L160 280Z" fill="#ffffff" opacity=".23"/>':c.detalhe==='mangas'?'<path d="M60 167 L88 145 L100 180 L74 197Z M180 167 L152 145 L140 180 L166 197Z" fill="#ffffff" opacity=".3"/>':'';
 const face=back?'':`<ellipse cx="120" cy="78" rx="48" ry="53" fill="${skin}"/><path d="M74 77 Q70 29 120 28 Q170 29 166 77 L156 61 Q120 43 84 62Z" fill="${hair}" />${hairShape?hairShape.replace('<path','<path fill="'+hair+'"'):''}<path d="M91 84 Q102 78 111 84 M129 84 Q138 78 149 84" stroke="${hair}" stroke-width="${c.sobrancelha==='grossa'?6:c.sobrancelha==='fina'?2:4}" fill="none" stroke-linecap="round"/><ellipse cx="101" cy="94" rx="4" ry="5" fill="${eyes}"/><ellipse cx="139" cy="94" rx="4" ry="5" fill="${eyes}"/><path d="M117 95 L112 112 L121 114" fill="none" stroke="#9b654e" stroke-width="3" stroke-linecap="round"/><path d="M108 125 Q120 132 132 125" fill="none" stroke="#854b43" stroke-width="3" stroke-linecap="round"/><g fill="${hair}">${beardSvg}</g>`;
 const bodyFront=`<path d="M95 128 L78 137 L51 160 L29 236 L48 246 L77 190 L80 290 L160 290 L163 190 L192 246 L211 236 L189 160 L162 137 L145 128Z" fill="${shirt}" stroke="#111" stroke-opacity=".22" stroke-width="2"/>${shirtPattern}<path d="M103 129 Q120 145 137 129" fill="none" stroke="#f5f5f0" stroke-width="5" opacity=".75"/><path d="M80 290 L160 290 L165 340 L124 345 L120 320 L115 345 L75 340Z" fill="${shorts}"/><path d="M78 339 L114 342 L110 440 L78 440Z M126 342 L162 339 L162 440 L130 440Z" fill="${socks}"/><path d="M76 433 L111 433 L116 450 L68 456 Q63 450 76 433Z M130 433 L164 433 L174 456 L126 450Z" fill="${boots}"/><path d="M81 345 V425 M158 345 V425" stroke="#222" stroke-opacity=".2" stroke-width="3"/><path d="M78 158 L52 235 M162 158 L188 235" stroke="${skin}" stroke-width="19" stroke-linecap="round"/><path d="M45 232 L38 270 M195 232 L202 270" stroke="${skin}" stroke-width="18" stroke-linecap="round"/><path d="M45 270 L38 282 M195 270 L202 282" stroke="${skin}" stroke-width="18" stroke-linecap="round"/><text x="120" y="213" text-anchor="middle" font-family="Arial" font-weight="900" font-size="43" fill="#fff" stroke="#000" stroke-opacity=".18" stroke-width="1">${num}</text>`;
 const bodyBack=`<ellipse cx="120" cy="78" rx="48" ry="53" fill="${skin}"/><path d="M68 82 Q70 34 120 32 Q170 34 172 82 L160 75 Q150 55 120 58 Q90 55 80 78Z" fill="${hair}"/><path d="M95 128 L78 137 L51 160 L29 236 L48 246 L77 190 L80 290 L160 290 L163 190 L192 246 L211 236 L189 160 L162 137 L145 128Z" fill="${shirt}" stroke="#111" stroke-opacity=".22" stroke-width="2"/>${shirtPattern}<path d="M103 129 Q120 145 137 129" fill="none" stroke="#f5f5f0" stroke-width="5" opacity=".75"/><text x="120" y="178" text-anchor="middle" font-family="Arial" font-weight="800" font-size="12" letter-spacing="2" fill="#fff">${name}</text><text x="120" y="239" text-anchor="middle" font-family="Arial" font-weight="900" font-size="54" fill="#fff" stroke="#000" stroke-opacity=".2" stroke-width="1">${num}</text><path d="M80 290 L160 290 L165 340 L124 345 L120 320 L115 345 L75 340Z" fill="${shorts}"/><path d="M78 339 L114 342 L110 440 L78 440Z M126 342 L162 339 L162 440 L130 440Z" fill="${socks}"/><path d="M76 433 L111 433 L116 450 L68 456 Q63 450 76 433Z M130 433 L164 433 L174 456 L126 450Z" fill="${boots}"/><path d="M78 158 L52 235 M162 158 L188 235" stroke="${skin}" stroke-width="19" stroke-linecap="round"/><path d="M45 232 L38 270 M195 232 L202 270" stroke="${skin}" stroke-width="18" stroke-linecap="round"/>`;
 const accessory=c.acessorio==='corrente'?'<path d="M100 139 Q120 166 140 139" fill="none" stroke="#e0c16e" stroke-width="4"/>':c.acessorio==='brinco'?'<circle cx="166" cy="103" r="5" fill="#e0c16e"/>':c.acessorio==='munhequeira'?'<path d="M34 264 L48 267 M192 267 L206 264" stroke="#fff" stroke-width="9"/>':c.acessorio==='faixa'?'<path d="M74 66 Q120 48 166 66" stroke="#e33e43" stroke-width="10" fill="none"/>':c.acessorio==='tatuagem'?'<path d="M183 196 l8 8 -8 8 8 8" stroke="#26332b" stroke-width="4" fill="none"/>':c.acessorio==='oculos'?'<g fill="none" stroke="#171717" stroke-width="5"><rect x="84" y="84" width="30" height="18" rx="5"/><rect x="126" y="84" width="30" height="18" rx="5"/><path d="M114 91 H126"/></g>':'';
 const defs='<defs><linearGradient id="jerseyShade" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient><linearGradient id="skinShade" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>';
 preview.innerHTML=`<svg viewBox="0 0 240 480" role="img" aria-label="Jogador em ${back?'vista traseira':'vista frontal'}" xmlns="http://www.w3.org/2000/svg">${defs}<ellipse cx="120" cy="462" rx="92" ry="10" fill="#000" opacity=".25"/><g transform="translate(0 4) scale(1 ${c.corpo==='alto'?1.04:1})">${back?bodyBack:bodyFront}${face}${accessory}</g></svg>`;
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
