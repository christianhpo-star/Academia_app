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
    messagingSenderId:'309952135309',
    googleWebClientId:'309952135309-13jhal25tr95h7ff583tls67ngrqgfuq.apps.googleusercontent.com'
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
      const hasSession=Boolean(root.localStorage?.getItem?.('forja.cloud.owner.v1') || root.localStorage?.getItem?.('forja.cloud.sync.meta.v1'));
      if(!hasSession){cb(null);return;}
      const observe=()=>{
        root.removeEventListener?.('online',observe);
        void loadSdk().then(({authMod,auth})=>{
        authMod.onAuthStateChanged(auth,u=>cb(mapUser(u)));
        }).catch(()=>{
          loadedPromise=null;
          root.addEventListener?.('online',observe,{once:true});
        });
      };
      observe();
    },
    async signInGoogle(){
      try{
        const nativePlugin=root.Capacitor?.Plugins?.ForjaGoogleAuth;
        const isNative=Boolean(root.Capacitor?.isNativePlatform?.());
        if(nativePlugin&&typeof nativePlugin.signIn==='function'){
          const nativeRes=await nativePlugin.signIn({clientId:CONFIG.googleWebClientId});
          if(!nativeRes?.ok){
            return {ok:false,error:nativeRes?.cancelled?'Login com Google cancelado.':'Não foi possível entrar com Google no aparelho.'};
          }
          const {authMod,auth}=await loadSdk();
          const cred=authMod.GoogleAuthProvider.credential(nativeRes.idToken);
          const res=await authMod.signInWithCredential(auth,cred);
          return {ok:true,user:mapUser(res.user)};
        }
        if(isNative){
          return {ok:false,error:'Login com Google requer a versão atualizada do app. Use E-mail e senha.'};
        }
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
      const nativePlugin=root.Capacitor?.Plugins?.ForjaGoogleAuth;
      if(nativePlugin&&typeof nativePlugin.signOut==='function'){
        await nativePlugin.signOut({clientId:CONFIG.googleWebClientId}).catch(()=>{});
      }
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
      const snap=await fsMod.getDocFromServer(fsMod.doc(db,'users',uid,'sync','state'));
      return snap.exists()?snap.data():null;
    },
    async writeState(uid,doc,expected,active){
      const {fsMod,db}=await loadSdk();
      const ref=fsMod.doc(db,'users',uid,'sync','state');
      await fsMod.runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        if(!active())throw Object.assign(new Error('stale_session'),{code:'stale_session'});
        const current=snap.exists()?snap.data():null;
        if(Boolean(current)!==Boolean(expected)||current?.revision!==expected?.revision||
           current?.payloadJson!==expected?.payloadJson){
          throw Object.assign(new Error('revision_conflict'),{code:'revision_conflict'});
        }
        tx.set(ref,doc);
      });
    },
    async readAccountRole(uid){
      const {fsMod,db}=await loadSdk();
      const profile=await fsMod.getDocFromServer(fsMod.doc(db,'users',uid));
      return profile.exists()?profile.data().role:null;
    },
    async listStudentRelationships(uid){
      const {fsMod,db}=await loadSdk();
      const q=fsMod.query(fsMod.collection(db,'relationships'),fsMod.where('studentUid','==',uid));
      const snap=await fsMod.getDocs(q);
      return snap.docs.map(d=>({id:d.id,...d.data()}));
    },
    async updateRelationshipStatus(relId,status){
      const {fsMod,db}=await loadSdk();
      await fsMod.updateDoc(fsMod.doc(db,'relationships',relId),{status,updatedAt:Date.now()});
    },
    async listAssignedPlans(uid){
      const {fsMod,db}=await loadSdk();
      const snap=await fsMod.getDocs(fsMod.collection(db,'users',uid,'assignedPlans'));
      return snap.docs.map(d=>({id:d.id,...d.data()}));
    },
    async updateAssignedPlanStatus(uid,planId,status){
      const {fsMod,db}=await loadSdk();
      await fsMod.updateDoc(fsMod.doc(db,'users',uid,'assignedPlans',planId),{status,updatedAt:Date.now()});
    },
    async listTrainerRelationships(uid){
      const {fsMod,db}=await loadSdk();
      const q=fsMod.query(fsMod.collection(db,'relationships'),fsMod.where('trainerUid','==',uid));
      const snap=await fsMod.getDocs(q);
      return snap.docs.map(d=>({id:d.id,...d.data()}));
    },
    async inviteStudent(trainerUid,studentUid){
      const cleanStudent=String(studentUid||'').trim();
      if(!cleanStudent||cleanStudent===trainerUid)throw new Error('Código de aluno inválido.');
      const {fsMod,db}=await loadSdk();
      const now=Date.now();
      const relId=trainerUid+'_'+cleanStudent;
      await fsMod.setDoc(fsMod.doc(db,'relationships',relId),{
        trainerUid,
        studentUid:cleanStudent,
        status:'pending',
        createdAt:now,
        updatedAt:now
      });
      return relId;
    },
    async assignPlanToStudent(trainerUid,studentUid,plan){
      const blocks=plan?.blocks;
      if(!Array.isArray(blocks)||!blocks.length||blocks.length>7||
        !blocks.every(b=>Array.isArray(b?.exerciseIds)&&b.exerciseIds.length>0&&b.exerciseIds.length<=200&&
          b.exerciseIds.every(id=>typeof id==='string'&&id.trim())))
        throw new Error('A ficha precisa de exercícios válidos em cada bloco.');
      const cleanStudent=String(studentUid||'').trim();
      if(!cleanStudent||cleanStudent===trainerUid)throw new Error('Aluno inválido.');
      const {fsMod,db}=await loadSdk();
      const now=Date.now();
      const planId='plan_'+now.toString(36);
      await fsMod.setDoc(fsMod.doc(db,'users',cleanStudent,'assignedPlans',planId),{
        authorUid:trainerUid,
        title:String(plan?.title||'Ficha FORJA LAB').slice(0,120),
        blocks,
        status:'proposed',
        createdAt:now,
        updatedAt:now
      });
      return planId;
    }
  };
})(typeof globalThis!=='undefined'?globalThis:this);
