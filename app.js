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
const avatarPadrao = { pele:'#f1c7a5', cabelo:'curto', corCabelo:'#171717', sobrancelha:'normal', barba:'nenhuma', blusa:'#e43e42', short:'#202a35', calcado:'tenis', acessorio:'nenhum' };
let avatarConfig = {...avatarPadrao};
const avatarCampos = { pele:'avPele', cabelo:'avCabelo', corCabelo:'avCorCabelo', sobrancelha:'avSobrancelha', barba:'avBarba', blusa:'avBlusa', short:'avShort', calcado:'avCalcado', acessorio:'avAcessorio' };
const obter = id => document.getElementById(id);
let usuarioAtual = null;

function chaveFoto() {
  return usuarioAtual ? 'rcpv7_foto_' + usuarioAtual.id : '';
}

let avatarRenderer, avatarScene, avatarCamera, avatarControls, avatarPlayer, avatarFrame;
async function prepararCenaAvatar() {
  if (avatarRenderer) return;
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  THREE_MODULE = THREE;
  const { OrbitControls } = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js');
  avatarScene = new THREE.Scene();
  avatarScene.background = new THREE.Color('#17251b');
  avatarScene.fog = new THREE.Fog('#17251b', 7, 15);
  avatarCamera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  avatarCamera.position.set(0, 1.45, 5.8);
  avatarRenderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
  avatarRenderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  avatarRenderer.shadowMap.enabled = true;
  avatarRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
  avatarRenderer.outputColorSpace = THREE.SRGBColorSpace;
  avatarRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  avatarRenderer.toneMappingExposure = 1.25;
  avatarControls = new OrbitControls(avatarCamera, avatarRenderer.domElement);
  avatarControls.enableDamping = true;
  avatarControls.enablePan = false;
  avatarControls.minDistance = 4.6;
  avatarControls.maxDistance = 9;
  avatarControls.target.set(0, 1.15, 0);
  avatarControls.maxPolarAngle = Math.PI * .78;
  avatarScene.add(new THREE.HemisphereLight(0xdfffe5, 0x253329, 2.1));
  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-3, 6, 5); key.castShadow = true; avatarScene.add(key);
  const rim = new THREE.DirectionalLight(0x72d889, 2.3);
  rim.position.set(4, 3, -4); avatarScene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.1, 64), new THREE.MeshStandardMaterial({color:'#263b2b', roughness:.9}));
  floor.rotation.x = -Math.PI/2; floor.position.y = -.03; floor.receiveShadow = true; avatarScene.add(floor);
  avatarRenderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
  preview.innerHTML = '';
  preview.appendChild(avatarRenderer.domElement);
  const resize = () => {
    if (!avatarRenderer || !preview.isConnected) return;
    const w = Math.max(1, preview.clientWidth), h = Math.max(1, preview.clientHeight);
    avatarRenderer.setSize(w, h, false);
    avatarCamera.aspect = w / h; avatarCamera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(preview); resize();
  const animate = () => {
    avatarFrame = requestAnimationFrame(animate);
    avatarControls.update();
    avatarRenderer.render(avatarScene, avatarCamera);
  };
  animate();
}
function desenharAvatar() {
  prepararCenaAvatar().then(() => {
    if (!avatarRenderer) return;
    if (avatarRenderer.domElement.parentElement !== preview) {
      preview.innerHTML = '';
      preview.appendChild(avatarRenderer.domElement);
      const w = Math.max(1, preview.clientWidth), h = Math.max(1, preview.clientHeight);
      avatarRenderer.setSize(w, h, false);
      avatarCamera.aspect = w / h;
      avatarCamera.updateProjectionMatrix();
    }
    rebuildAvatarModel();
  }).catch(error => {
    console.error('Não foi possível iniciar o avatar 3D:', error);
    preview.innerHTML = '<div class="avatar-fallback">Seu navegador não conseguiu abrir o modo 3D. Tente atualizar a página.</div>';
  });
}
let THREE_MODULE;
async function rebuildAvatarModel() {
  if (!avatarScene) return;
  if (!THREE_MODULE) THREE_MODULE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const THREE = THREE_MODULE;
  if (avatarPlayer) { avatarScene.remove(avatarPlayer); avatarPlayer.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose()); } }); }
  const a = avatarConfig, group = new THREE.Group(); avatarPlayer = group; avatarScene.add(group);
  const mat = (color, roughness=.68, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const skin = mat(a.pele), hair = mat(a.corCabelo), shirt = mat(a.blusa), shorts = mat(a.short), white = mat('#f4f4ed'), dark = mat('#18221c'), gold = mat('#d9b76b',.35,.65);
  const sphere = (name,x,y,z,sx,sy,sz,material) => { const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),material); m.name=name; m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; group.add(m); return m; };
  const limb = (name,x1,y1,z1,x2,y2,z2,r1,r2,material) => { const p1=new THREE.Vector3(x1,y1,z1),p2=new THREE.Vector3(x2,y2,z2),d=new THREE.Vector3().subVectors(p2,p1); const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),20),material); m.name=name; m.position.copy(p1).add(p2).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); m.castShadow=true; group.add(m); return m; };
  // pernas, meiões e chuteiras
  for (const side of [-1,1]) {
    const x=side*.23;
    limb('coxa',x,.92,0,x*1.04,.48,0,.14,.115,skin);
    limb('meiao',x*1.04,.49,0,x*1.05,.12,0,.105,.085,white);
    sphere('chuteira',x*1.05,.085,.09,.14,.085,.25,dark);
    for(let i=0;i<3;i++) sphere('trava',x*1.05,.025,.0+i*.11,.025,.035,.025,gold);
  }
  // calção e tronco com formato esportivo
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(.36,.29,.72,32,1),shirt); torso.position.y=1.62; torso.castShadow=true; group.add(torso);
  const shortsMesh = new THREE.Mesh(new THREE.CylinderGeometry(.31,.34,.34,32),shorts); shortsMesh.position.y=1.08; shortsMesh.castShadow=true; group.add(shortsMesh);
  // gola e detalhes da camisa
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.105,.025,10,32),white); collar.position.set(0,1.99,.005); collar.rotation.x=Math.PI/2; group.add(collar);
  const stripeMat = mat('#ffffff',.5);
  for(const side of [-1,1]) {
    limb('braco',side*.31,1.86,0,side*.48,1.42,.015,.105,.085,skin);
    sphere('mao',side*.48,1.35,.02,.09,.11,.09,skin);
    limb('manga',side*.31,1.88,0,side*.39,1.68,0,.12,.105,shirt);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(.035,.52,.012),stripeMat); stripe.position.set(side*.19,1.62,.294); group.add(stripe);
  }
  // pescoço e cabeça
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.2,24),skin); neck.position.y=2.05; group.add(neck);
  sphere('cabeca',0,2.39,0,.29,.37,.27,skin);
  // orelhas, nariz, olhos e sobrancelhas
  for(const side of [-1,1]) {
    sphere('orelha',side*.29,2.38,0,.065,.105,.07,skin);
    sphere('olho',side*.105,2.43,.245,.035,.045,.018,dark);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(.09,a.sobrancelha==='grossa'?.035:.018,.025),hair); brow.position.set(side*.105,2.51,.25); group.add(brow);
  }
  sphere('nariz',0,2.36,.27,.045,.07,.055,skin);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(.09,.012,.018),mat('#713e38')); mouth.position.set(0,2.24,.255); group.add(mouth);
  // penteado configurável
  if(a.cabelo!=='careca' && a.acessorio!=='bone') {
    const cap=sphere('cabelo',0,2.66,-.005,.30,.17,.28,hair);
    if(a.cabelo==='longo') { sphere('cabelo-lateral',-.25,2.39,-.01,.09,.31,.13,hair); sphere('cabelo-lateral',.25,2.39,-.01,.09,.31,.13,hair); }
    if(a.cabelo==='cacheado'||a.cabelo==='crespo') for(let i=0;i<9;i++){const ang=i*Math.PI*2/9;sphere('cacho',Math.cos(ang)*.22,2.68+Math.sin(ang)*.035,Math.sin(ang)*.2,.085,.085,.085,hair);}
    if(a.cabelo==='degrade') { sphere('degrade',0,2.55,-.18,.25,.12,.12,hair); }
  }
  if(a.barba==='bigode') { sphere('bigode',0,2.29,.265,.11,.035,.025,hair); }
  if(a.barba==='cavanhaque'||a.barba==='barba') { sphere('barba',0,2.17,.19,.16,.09,.11,hair); if(a.barba==='barba'){sphere('barba-l',-.2,2.28,.04,.07,.16,.09,hair);sphere('barba-r',.2,2.28,.04,.07,.16,.09,hair);} }
  if(a.acessorio==='bone') { const cap=sphere('bone',0,2.69,.015,.32,.09,.29,mat('#54b96b')); const visor=new THREE.Mesh(new THREE.BoxGeometry(.42,.035,.24),mat('#347a43')); visor.position.set(0,2.65,.25); group.add(visor); }
  if(a.acessorio==='oculos') for(const side of [-1,1]) { const lens=new THREE.Mesh(new THREE.BoxGeometry(.16,.095,.025),dark); lens.position.set(side*.105,2.43,.27); group.add(lens); }
  if(a.acessorio==='corrente') { const chain=new THREE.Mesh(new THREE.TorusGeometry(.19,.012,8,48,Math.PI),gold); chain.position.set(0,1.89,.13); chain.rotation.x=Math.PI; group.add(chain); }
  if(a.acessorio==='brinco') sphere('brinco',.31,2.32,.015,.025,.04,.025,gold);
  if(a.acessorio==='relogio') { const watch=new THREE.Mesh(new THREE.BoxGeometry(.1,.07,.07),gold); watch.position.set(.48,1.39,.02); group.add(watch); }
  group.position.y=0;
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
    if (campo) campo.value = avatarConfig[chave] || avatarPadrao[chave];
  });
}
Object.entries(avatarCampos).forEach(([chave,id]) => {
  obter(id)?.addEventListener('change', campo => {
    avatarConfig[chave] = campo.target.value;
    imagemPerfil = '';
    mostrarImagem();
  });
});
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
  avatarConfig = {...avatarPadrao, ...(perfil.rcpv_avatar_config || {})};
  preencherControlesAvatar();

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
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    modal.classList.add('show');
    message.textContent = 'Faça login para acessar seu perfil.';
    return;
  }

  const carregou = await carregarPerfil();

  if (carregou) {
    const escolha = obter('modoEscolha');
    const area = obter('areaPersonalizacao');
    if (escolha) escolha.hidden = false;
    if (area) area.hidden = true;
    perfilModal.classList.add('show');
    document.body.classList.add('perfil-aberto');
  }
};

document.getElementById('abrirMeuPerfil')
  ?.addEventListener('click', window.abrirPerfilRCPV);

document.getElementById('fecharPerfil')?.addEventListener('click', () => {
  perfilModal.classList.remove('show');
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

fotoInput?.addEventListener('change', () => {
  const arquivo = fotoInput.files && fotoInput.files[0];
  if (!arquivo) return;

  if (!arquivo.type.startsWith('image/')) {
    mensagem.textContent = 'Escolha uma imagem JPG, PNG ou WEBP.';
    fotoInput.value = '';
    return;
  }

  if (arquivo.size > 8 * 1024 * 1024) {
    mensagem.textContent = 'A foto deve ter no máximo 8 MB.';
    fotoInput.value = '';
    return;
  }

  mensagem.textContent = 'Carregando foto...';

  // Mostra a foto imediatamente, sem esperar a conversão.
  const urlTemporaria = URL.createObjectURL(arquivo);
  const previa = new Image();

  previa.onload = () => {
    const limite = 480;
    const escala = Math.min(1, limite / Math.max(previa.naturalWidth, previa.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(previa.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(previa.naturalHeight * escala));
    const contexto = canvas.getContext('2d');

    if (!contexto) {
      mensagem.textContent = 'Não foi possível preparar a foto neste aparelho.';
      URL.revokeObjectURL(urlTemporaria);
      return;
    }

    contexto.drawImage(previa, 0, 0, canvas.width, canvas.height);
    imagemPerfil = canvas.toDataURL('image/jpeg', 0.72);
    mostrarImagem();
    mensagem.textContent = 'Foto carregada! Agora toque em Salvar perfil.';
    URL.revokeObjectURL(urlTemporaria);
  };

  previa.onerror = () => {
    mensagem.textContent = 'Esse formato não abriu. Tente uma foto JPG ou PNG.';
    URL.revokeObjectURL(urlTemporaria);
  };

  previa.src = urlTemporaria;
});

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
