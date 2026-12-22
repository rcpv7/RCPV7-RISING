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
 const skin=c.pele||'#e8b995', hair=c.corCabelo||'#171717', shirt=c.corCamisa||c.blusa||'#e33e43', shorts=c.short||'#202a35', socks=c.meiao||'#f4f4ed', boots=c.chuteira||'#171717', eyes=c.olhos||'#29201c';
 const broad=c.corpo==='forte'?1.1:c.corpo==='magro'?.9:1;
 const num=esc(c.numero||'7'), name=esc((c.nomeCamisa||'RISING').toUpperCase().slice(0,12));
 const hairShapes={
  degrade:'<path d="M111 91 Q108 38 160 34 Q212 38 209 91 L196 75 Q185 61 160 62 Q135 61 124 75Z"/>',
  social:'<path d="M111 91 Q108 38 160 34 Q212 38 209 91 L197 66 Q174 75 133 59Z"/>',
  curto:'<path d="M111 91 Q110 43 160 38 Q210 43 209 91 L196 77 L124 77Z"/>',
  cacheado:'<path d="M110 91 Q101 48 124 48 Q126 24 148 41 Q163 15 180 42 Q204 27 214 61 L209 94Z"/>',
  crespo:'<path d="M108 92 Q96 43 122 47 Q124 22 146 40 Q162 13 181 40 Q207 25 216 65 L210 94Z"/>',
  moicano:'<path d="M121 89 Q119 49 139 48 Q145 9 162 20 Q181 5 187 49 Q204 53 199 91Z"/>',
  longo:'<path d="M110 91 Q108 37 160 34 Q212 37 210 91 L220 173 L198 184 L194 83 Q160 59 126 83 L122 184 L100 173Z"/>'
 };
 let hairShape=c.cabelo==='careca'?'':(hairShapes[c.cabelo]||hairShapes.degrade).replace('<path','<path fill="'+hair+'"');
 const beard=c.barba||'nenhuma';
 let beardSvg='';
 if(beard==='sombra') beardSvg='<path d="M120 123 Q160 145 200 123 L193 151 Q160 166 127 151Z" opacity=".42"/>';
 if(beard==='bigode') beardSvg='<path d="M139 119 Q149 112 160 120 Q171 112 181 119 Q176 132 160 128 Q144 132 139 119Z"/>';
 if(beard==='cavanhaque') beardSvg='<path d="M142 125 Q160 133 178 125 L173 153 Q160 163 147 153Z"/><path d="M139 118 Q149 112 160 119 Q171 112 181 118 Q175 130 160 127 Q145 130 139 118Z"/>';
 if(['barba-curta','barba-cheia','barba-longa'].includes(beard)) beardSvg='<path d="M116 116 Q126 139 140 141 Q160 154 180 141 Q194 137 204 116 L197 153 Q184 176 160 178 Q136 176 123 153Z"/>'+(beard==='barba-longa'?'<path d="M130 151 Q160 178 190 151 L180 191 Q160 207 140 191Z"/>':'');
 const pattern=c.detalhe==='listras'?'<path d="M124 177 V325 H143 V174Z M177 174 V325 H196 V177Z" fill="#fff" opacity=".2"/>':c.detalhe==='faixa'?'<path d="M148 168 H172 V328 H148Z" fill="#fff" opacity=".24"/>':c.detalhe==='diagonal'?'<path d="M90 205 L111 177 L232 305 L211 326Z" fill="#fff" opacity=".2"/>':c.detalhe==='mangas'?'<path d="M82 194 L116 169 L132 203 L99 222Z M238 194 L204 169 L188 203 L221 222Z" fill="#fff" opacity=".3"/>':'';
 const accessories=c.acessorio==='corrente'?'<path d="M137 166 Q160 199 183 166" fill="none" stroke="#e7c56f" stroke-width="4"/>':c.acessorio==='brinco'?'<circle cx="207" cy="113" r="5" fill="#e7c56f"/>':c.acessorio==='munhequeira'?'<path d="M54 305 L75 311 M245 311 L266 305" stroke="#f3f1e8" stroke-width="12"/>':c.acessorio==='faixa'?'<path d="M113 69 Q160 48 207 69" stroke="#e33e43" stroke-width="10" fill="none"/>':c.acessorio==='tatuagem'?'<path d="M239 245 l10 10 -10 10 10 10" stroke="#26332b" stroke-width="4" fill="none"/>':c.acessorio==='oculos'?'<g fill="none" stroke="#171717" stroke-width="5"><rect x="120" y="94" width="31" height="20" rx="7"/><rect x="169" y="94" width="31" height="20" rx="7"/><path d="M151 101 H169"/></g>':'';
 const head=back?'<ellipse cx="160" cy="91" rx="47" ry="55" fill="url(#skin)"/>':`<ellipse cx="160" cy="91" rx="47" ry="55" fill="url(#skin)"/><path d="M119 100 Q113 56 160 51 Q207 56 201 100" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="3"/><path d="M130 99 Q142 92 151 99 M169 99 Q178 92 190 99" stroke="${hair}" stroke-width="${c.sobrancelha==='grossa'?6:c.sobrancelha==='fina'?2:4}" fill="none" stroke-linecap="round"/><ellipse cx="142" cy="110" rx="4.5" ry="5.5" fill="${eyes}"/><ellipse cx="178" cy="110" rx="4.5" ry="5.5" fill="${eyes}"/><circle cx="143" cy="108" r="1.5" fill="#fff"/><circle cx="179" cy="108" r="1.5" fill="#fff"/><path d="M160 111 L154 130 Q160 134 166 130" fill="none" stroke="#a66d55" stroke-width="2.5" stroke-linecap="round"/><path d="M149 145 Q160 151 171 145" fill="none" stroke="#854b43" stroke-width="2.8" stroke-linecap="round"/><g fill="${hair}">${beardSvg}</g>`;
 const torso=`<path d="M132 151 L111 161 L82 183 L58 280 L83 291 L111 220 L112 343 Q160 359 208 343 L209 220 L237 291 L262 280 L238 183 L209 161 L188 151Z" fill="url(#jersey)" stroke="#111" stroke-opacity=".22" stroke-width="2"/>${pattern}<path d="M137 154 Q160 176 183 154" fill="none" stroke="#f5f5f0" stroke-width="6" opacity=".8"/><path d="M111 220 L126 231 M209 220 L194 231" stroke="#fff" stroke-opacity=".2" stroke-width="3"/><path d="M112 343 Q160 351 208 343" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3"/>`;
 const shortsSvg='<path d="M112 341 Q160 350 208 341 L216 405 L171 410 L160 386 L149 410 L104 405Z" fill="url(#shorts)"/><path d="M160 354 L160 390" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>';
 const legs='<path d="M108 400 L151 404 L145 495 L108 495Z M169 404 L212 400 L212 495 L175 495Z" fill="url(#skin)"/><path d="M108 456 L145 456 L143 493 L108 493Z M175 456 L212 456 L212 493 L175 493Z" fill="'+socks+'"/><path d="M105 486 Q126 481 145 489 L151 510 L96 516 Q91 506 105 486Z M175 489 Q194 481 215 486 L224 516 L169 510Z" fill="'+boots+'"/><path d="M100 508 Q125 514 150 507 M170 507 Q195 514 220 508" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>';
 const arms='<path d="M91 190 Q77 227 64 280 L54 311 Q51 326 63 329 Q75 330 81 315 L100 265 L119 215Z M229 190 Q243 227 256 280 L266 311 Q269 326 257 329 Q245 330 239 315 L220 265 L201 215Z" fill="url(#skin)" stroke="#000" stroke-opacity=".1" stroke-width="2"/><path d="M54 310 Q67 315 80 310 L77 335 Q64 341 52 331Z M240 310 Q253 315 266 310 L268 331 Q256 341 243 335Z" fill="url(#skin)"/>';
 const jerseyText=back?`<text x="160" y="222" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" letter-spacing="2" fill="#fff">${name}</text><text x="160" y="294" text-anchor="middle" font-family="Arial" font-weight="900" font-size="58" fill="#fff" stroke="#000" stroke-opacity=".2" stroke-width="1">${num}</text>`:`<text x="160" y="263" text-anchor="middle" font-family="Arial" font-weight="900" font-size="48" fill="#fff" stroke="#000" stroke-opacity=".15" stroke-width="1">${num}</text><text x="160" y="282" text-anchor="middle" font-family="Arial" font-weight="800" font-size="8" letter-spacing="2" fill="#fff" opacity=".85">RCPV 7 RISING</text>`;
 const defs='<defs><linearGradient id="jersey" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".48" stop-color="'+shirt+'"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient><linearGradient id="skin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="'+skin+'"/><stop offset="1" stop-color="#5b3328" stop-opacity=".22"/></linearGradient><linearGradient id="shorts" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="'+shorts+'"/></linearGradient><filter id="shadow" x="-30%" y="-20%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter></defs>';
 preview.innerHTML=`<svg viewBox="0 0 320 535" role="img" aria-label="Jogador em ${back?'vista traseira':'vista frontal'}" xmlns="http://www.w3.org/2000/svg">${defs}<ellipse cx="160" cy="520" rx="82" ry="9" fill="#000" opacity=".28" filter="url(#shadow)"/><g transform="translate(0 3) scale(1 ${c.corpo==='alto'?1.025:1})">${arms}<path d="M145 137 H175 V169 H145Z" fill="url(#skin)"/>${torso}${shortsSvg}${legs}${head}${hairShape}${!back?jerseyText:`<text x="160" y="222" text-anchor="middle" font-family="Arial" font-weight="900" font-size="15" letter-spacing="2" fill="#fff">${name}</text><text x="160" y="294" text-anchor="middle" font-family="Arial" font-weight="900" font-size="58" fill="#fff">${num}</text>`}${accessories}</g></svg>`;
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
