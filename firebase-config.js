/* Public Firebase Web SDK configuration & adapter for FORJA LAB (forja-lab-app).
 * Firebase Web API keys are public client identifiers; access is enforced by firestore.rules.
 */
(function(root){
  'use strict';
  const FIREBASE_SDK_VERSION='11.1.0';
  const CONFIG={
    projectId:'forja-lab-app',
    appId:'1:309952135309:web:bf51077e41d830e4c422c4',
    storageBucket:'forja-lab-app.firebasestorage.app',
    apiKey:'AIzaSyBtv_d3J84mgoni0EQhFNMOeHMEfoeJn7g',
    authDomain:'forja-lab-app.firebaseapp.com',
    messagingSenderId:'309952135309'
  };
  root.FORJA_FIREBASE_CONFIG=CONFIG;

  let loadedPromise=null;
  async function loadSdk(){
    if(loadedPromise)return loadedPromise;
    loadedPromise=(async()=>{
      const base=`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
      const [appMod,authMod,fsMod]=await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        import(`${base}/firebase-firestore.js`)
      ]);
      const app=appMod.getApps().length?appMod.getApp():appMod.initializeApp(CONFIG);
      const auth=authMod.getAuth(app);
      const db=fsMod.getFirestore(app);
      return {authMod,fsMod,auth,db};
    })();
    return loadedPromise;
  }

  function mapUser(u){
    return u?{uid:u.uid,email:u.email||'',displayName:u.displayName||''}:null;
  }

  function friendlyAuthError(err){
    const code=String(err?.code||'');
    if(code==='auth/invalid-credential'||code==='auth/wrong-password'||code==='auth/user-not-found')return 'E-mail ou senha incorretos.';
    if(code==='auth/invalid-email')return 'Informe um e-mail válido.';
    if(code==='auth/email-already-in-use')return 'Este e-mail já possui conta. Use "Entrar".';
    if(code==='auth/weak-password')return 'A senha deve ter pelo menos 6 caracteres.';
    if(code==='auth/popup-closed-by-user')return 'Login com Google cancelado.';
    if(code==='auth/network-request-failed')return 'Sem conexão no momento. Tente novamente online.';
    return 'Não foi possível concluir o login agora.';
  }

  root.ForjaFirebaseAdapter={
    onAuthChanged(cb){
      const hasSession=Boolean(root.localStorage?.getItem?.('forja.cloud.sync.meta.v1'));
      if(!hasSession){cb(null);return;}
      void loadSdk().then(({authMod,auth})=>{
        authMod.onAuthStateChanged(auth,u=>cb(mapUser(u)));
      }).catch(()=>{});
    },
    async signInGoogle(){
      try{
        const {authMod,auth}=await loadSdk();
        const res=await authMod.signInWithPopup(auth,new authMod.GoogleAuthProvider());
        return {ok:true,user:mapUser(res.user)};
      }catch(err){return {ok:false,error:friendlyAuthError(err)};}
    },
    async signInEmail(email,password){
      try{
        const {authMod,auth}=await loadSdk();
        const res=await authMod.signInWithEmailAndPassword(auth,email,password);
        return {ok:true,user:mapUser(res.user)};
      }catch(err){return {ok:false,error:friendlyAuthError(err)};}
    },
    async signUpEmail(email,password,displayName){
      try{
        const {authMod,auth}=await loadSdk();
        const res=await authMod.createUserWithEmailAndPassword(auth,email,password);
        if(displayName&&authMod.updateProfile)await authMod.updateProfile(res.user,{displayName});
        return {ok:true,user:mapUser(res.user)};
      }catch(err){return {ok:false,error:friendlyAuthError(err)};}
    },
    async signOut(){
      const {authMod,auth}=await loadSdk();
      await authMod.signOut(auth);
    },
    async ensureProfile(user){
      const {fsMod,db}=await loadSdk();
      const ref=fsMod.doc(db,'users',user.uid);
      const snap=await fsMod.getDoc(ref);
      const now=Date.now();
      if(!snap.exists()){
        await fsMod.setDoc(ref,{
          displayName:String(user.displayName||user.email||'Aluno').slice(0,120),
          email:String(user.email||'').slice(0,254),
          role:'student',
          createdAt:now,
          updatedAt:now
        });
      }else{
        await fsMod.updateDoc(ref,{
          displayName:String(user.displayName||snap.data().displayName||'Aluno').slice(0,120),
          updatedAt:now
        });
      }
    },
    async readState(uid){
      const {fsMod,db}=await loadSdk();
      const snap=await fsMod.getDoc(fsMod.doc(db,'users',uid,'sync','state'));
      return snap.exists()?snap.data():null;
    },
    async writeState(uid,doc){
      const {fsMod,db}=await loadSdk();
      await fsMod.setDoc(fsMod.doc(db,'users',uid,'sync','state'),doc);
    }
  };
})(typeof globalThis!=='undefined'?globalThis:this);
