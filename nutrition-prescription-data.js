/* Public runtime has no bundled individual meal plan. Keep parity with
   nutrition-prescription.json. A local plan is selected only after explicit
   import or restoration; no food, consumption or nutritional goal is inferred.
   Synthetic test documents are kept outside deployment assets. */
(function(root){
  'use strict';
  const data={"schemaVersion":2,"meals":{}};
  root.ForjaPrescription=data;
  if(typeof module!=='undefined'&&module.exports)module.exports=data;
})(typeof window!=='undefined'?window:globalThis);
