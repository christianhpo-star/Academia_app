/* FORJA offline quick catalogue. Branded product facts originate from user-supplied screenshots.
 * Non-branded foods use generic approximate reference values, not exact FDC-ID matches.
 * Households measures are rough estimates; no food is recorded automatically.
 */
(function installNutritionCatalog(root) {
  'use strict';
  const N = root.ForjaNutrition;
  const source = () => ({
    name:'Referência nutricional genérica',
    reference:'Estimativas aproximadas de alimentos padrão; valores ainda não vinculados a FDC ID verificado',
    license:'Referência informativa',
  });
  const p = (id,label,grams,factor=1) => ({id,label,grams,factor});

  // Curated from the TACO/NEPA-Unicamp 4th edition (2011), Table 1, per 100 g of EDIBLE portion.
  // The source permits partial reproduction with attribution. Household measures below are
  // heuristics and are NOT measured portions from the TACO study; real recipes vary.
  const TACO_PORTIONS={
    bife:[p('small','1 bife pequeno (aprox. 80 g prontos, sem osso)',80),p('medium','1 bife médio (aprox. 120 g prontos, sem osso)',120),p('100g','100 g da parte comestível',100)],
    fritas:[p('small','1 porção pequena (aprox. 80 g)',80),p('medium','1 porção média (aprox. 120 g)',120),p('100g','100 g preparados',100)],
    batata:[p('medium','1 porção média (aprox. 120 g)',120),p('100g','100 g preparados',100)],
    farofa:[p('spoon','1 colher de sopa (aprox. 15 g)',15),p('two','2 colheres de sopa (aprox. 30 g)',30),p('100g','100 g preparados',100)],
    arroz:[p('spoon','1 colher de servir (aprox. 45 g)',45),p('two','2 colheres de servir (aprox. 90 g)',90),p('100g','100 g cozidos',100)],
    feijao:[p('ladle','1 concha média (aprox. 100 g)',100),p('half','½ concha média (aprox. 50 g)',50),p('100g','100 g cozidos',100)],
    prato:[p('small','1 porção menor (aprox. 120 g)',120),p('medium','1 porção média (aprox. 200 g)',200),p('100g','100 g preparados',100)],
    salgado:[p('small','1 unidade pequena (aprox. 70 g)',70),p('medium','1 unidade média (aprox. 110 g)',110),p('100g','100 g preparados',100)],
    paoqueijo:[p('one','1 unidade média (aprox. 35 g)',35),p('two','2 unidades médias (aprox. 70 g)',70),p('100g','100 g preparados',100)],
    pao:[p('one','1 unidade média (aprox. 50 g)',50),p('half','½ unidade (aprox. 25 g)',25),p('100g','100 g',100)],
    paoforma:[p('slice','1 fatia (aprox. 25 g)',25),p('two','2 fatias (aprox. 50 g)',50),p('100g','100 g',100)],
    queijo:[p('slice','1 fatia (aprox. 30 g)',30),p('two','2 fatias (aprox. 60 g)',60),p('100g','100 g',100)],
    legumes:[p('medium','1 porção média (aprox. 100 g)',100),p('small','1 porção menor (aprox. 60 g)',60),p('100g','100 g',100)],
    salada:[p('small','1 porção pequena (aprox. 40 g)',40),p('medium','1 porção média (aprox. 80 g)',80),p('100g','100 g',100)],
    fruta:[p('one','1 porção média de polpa (aprox. 100 g)',100),p('large','1 porção maior (aprox. 150 g)',150),p('100g','100 g comestíveis',100)],
    ovo:[p('one','1 ovo médio preparado (aprox. 50 g)',50),p('two','2 ovos preparados (aprox. 100 g)',100),p('100g','100 g',100)],
  };
  const tacoRows = [[346,"Bife bovino — contrafilé sem gordura, grelhado","Carnes bovinas",194,35.9,0,4.5,null,"bife","bife boi bife de boi carne bovina carne de boi contrafile sem gordura"],[344,"Bife bovino — contrafilé com gordura, grelhado","Carnes bovinas",278,32.4,0,15.5,null,"bife","bife boi carne de boi contrafile com gordura"],[377,"Bife bovino — patinho grelhado","Carnes bovinas",219,35.9,0,7.3,null,"bife","bife de boi patinho bife bovino magro"],[381,"Picanha bovina com gordura, grelhada","Carnes bovinas",289,26.4,0,19.5,null,"bife","picanha bife churrasco carne boi"],[340,"Bife bovino à milanesa, frito","Carnes bovinas",352,20.6,12.2,24,0.4,"bife","bife empanado bife frito milanesa boi farinha rosca"],[429,"Bisteca suína grelhada (parte comestível)","Carnes suínas",280,28.9,0,17.4,null,"bife","bife porco bife de porco bisteca suina carne suina porco grelhado"],[428,"Bisteca suína frita (parte comestível)","Carnes suínas",311,33.7,0,18.5,null,"bife","bife porco bife de porco bisteca suina carne suina porco frito"],[432,"Lombo suíno assado","Carnes suínas",210,35.7,0,6.4,null,"bife","carne de porco lombo porco carne suina"],[435,"Pernil suíno assado","Carnes suínas",262,32.1,0,13.9,null,"bife","carne de porco pernil porco carne suina assada"],[410,"Filé de frango grelhado, sem pele","Frango e aves",159,32,0,2.5,null,"bife","frango grelhado peito frango filé frango frango na chapa"],[408,"Peito de frango cozido, sem pele","Frango e aves",163,31.5,0,3.2,null,"bife","frango cozido desfiado peito frango sem pele"],[401,"Filé de frango empanado à milanesa, frito","Frango e aves",221,28.5,7.5,7.8,1.1,"bife","frango empanado frango a milanesa file empanado filé empanado frango frito empanado"],[396,"Coxa de frango assada com pele","Frango e aves",215,28.5,0.1,10.4,null,"bife","coxa frango assado coxa de frango coxa assada"],[490,"Ovo frito","Ovos",240,15.6,1.2,18.6,null,"ovo","ovo frito ovo na frigideira"],[303,"Filé de merluza frito","Peixes",192,26.9,0,8.5,null,"bife","peixe frito merluza file peixe"],[306,"Filé de pescada empanado e frito","Peixes",283,21.4,5,19.1,null,"bife","peixe empanado pescada frita peixe a milanesa"],[93,"Batata frita em palitos (óleo)","Acompanhamentos",267,5,35.6,13.1,8.1,"fritas","batata frita batatas fritas batatinha frita fritas palito batata inglesa"],[91,"Batata inglesa cozida (sem óleo)","Acompanhamentos",52,1.2,11.9,null,1.3,"batata","batata cozida batata inglesa"],[88,"Batata-doce cozida","Acompanhamentos",77,0.6,18.4,0.1,2.2,"batata","batata doce cozida"],[132,"Mandioca frita (aipim)","Acompanhamentos",300,1.4,50.3,11.2,1.9,"fritas","mandioca frita aipim frito macaxeira frita"],[129,"Mandioca cozida (aipim)","Acompanhamentos",125,0.6,30.1,0.3,1.6,"batata","mandioca cozida aipim cozido macaxeira cozida"],[131,"Farofa de mandioca temperada","Acompanhamentos",406,2.1,80.3,9.1,7.8,"farofa","farofa farofa de mandioca farofa temperada"],[1,"Arroz integral cozido","Arroz e feijão",124,2.6,25.8,1,2.7,"arroz","arroz integral arroz cozido integral"],[561,"Feijão carioca cozido","Arroz e feijão",76,4.8,13.6,0.5,8.5,"feijao","feijao carioca feijão carioca feijão marrom feijao marrom"],[567,"Feijão-preto cozido (referência brasileira)","Arroz e feijão",77,4.5,14,0.5,8.4,"feijao","feijao preto feijão preto feijão-preto caldo feijao"],[539,"Feijão tropeiro mineiro","Pratos brasileiros",152,10.2,19.6,6.8,3.6,"prato","tropeiro feijao tropeiro feijão tropeiro mineiro"],[540,"Feijoada (referência TACO)","Pratos brasileiros",117,8.7,11.6,6.5,5.1,"prato","feijoada feijao com carne"],[542,"Macarrão à bolonhesa pronto","Pratos brasileiros",120,4.9,22.5,0.9,0.8,"prato","macarrao macarrão espaguete bolonhesa macarronada massa com carne"],[533,"Cuscuz de milho cozido, com sal","Pratos brasileiros",113,2.2,25.3,0.7,2.1,"prato","cuscuz milho cuscuz nordestino cuscuz de milho"],[537,"Estrogonofe de carne","Pratos brasileiros",173,15,3,10.8,null,"prato","strogonoff stroganoff strogonofe carne estrogonofe"],[538,"Estrogonofe de frango","Pratos brasileiros",157,17.6,2.6,8,null,"prato","strogonoff stroganoff strogonofe frango estrogonofe"],[386,"Coxinha de frango frita","Salgados e lanches",283,9.6,34.5,11.8,5,"salgado","coxinha coxinha frango salgado frito"],[56,"Pastel de carne frito","Salgados e lanches",388,10.1,43.8,20.1,1,"salgado","pastel de carne pastel frito pastelzinho"],[140,"Pão de queijo assado","Salgados e lanches",363,5.1,34.2,24.6,0.6,"paoqueijo","pao de queijo pão queijo pãozinho de queijo"],[53,"Pão francês (pão de sal)","Pães",300,8,58.6,3.1,2.3,"pao","pão francês pão de sal pãozinho pão careca cacetinho pao frances"],[52,"Pão de forma integral","Pães",253,9.4,49.9,3.7,6.9,"paoforma","pão integral pão de forma integral sanduiche"],[461,"Queijo minas frescal","Queijos",264,17.4,3.2,20.2,null,"queijo","queijo minas queijo fresco queijo minas frescal"],[463,"Queijo muçarela (mozarela)","Queijos",330,22.6,3,25.2,null,"queijo","queijo mussarela queijo muçarela mozzarella mozarela fatia queijo"],[100,"Brócolis cozido","Legumes e verduras",25,2.1,4.4,0.5,3.4,"legumes","brocolis brócolis verdura"],[109,"Cenoura cozida","Legumes e verduras",30,0.8,6.7,0.2,2.6,"legumes","cenoura cozida cenoura"],[157,"Tomate cru, com sementes","Legumes e verduras",15,1.1,3.1,0.2,1.2,"salada","tomate salada tomate cru"],[78,"Alface crespa crua","Legumes e verduras",11,1.3,1.7,0.2,1.8,"salada","alface salada alface crespa"],[182,"Banana-prata crua","Frutas",98,1.3,26,0.1,2,"fruta","banana prata banana-prata"],[222,"Maçã Fuji com casca","Frutas",56,0.3,15.2,null,1.3,"fruta","maca maçã fuji fruta"],[225,"Mamão Formosa cru","Frutas",45,0.8,11.6,0.1,1.8,"fruta","mamão mamao formosa"],[545,"Salada de legumes com maionese","Pratos brasileiros",96,1.1,8.9,7,2.2,"prato","salada de maionese maionese de batata"],[546,"Salada de legumes cozidos no vapor","Acompanhamentos",35,2,7.1,0.3,2.5,"legumes","legumes no vapor seleta legumes cozidos"],[547,"Salpicão de frango","Pratos brasileiros",148,13.9,4.6,7.8,0.4,"prato","salpicao salpicão de frango salada frango"],[525,"Acarajé","Pratos brasileiros",289,8.3,19.1,19.9,9.4,"salgado","acaraje acarajé baiano"],[526,"Arroz carreteiro","Pratos brasileiros",154,10.8,11.6,7.1,1.5,"prato","arroz carreteiro arroz com carne"],[527,"Baião de dois","Pratos brasileiros",136,6.2,20.4,3.2,5.1,"prato","baiao baião de dois arroz feijão"],[529,"Bife à cavalo com contrafilé e ovo","Pratos brasileiros",291,23.7,0,21.1,null,"bife","bife cavalo bife com ovo bife a cavalo"],[530,"Bolinho de arroz frito","Salgados e lanches",274,8,41.7,8.3,2.7,"salgado","bolinho arroz bolinho de arroz salgado frito"]];
  // Frutas brasileiras adicionais: TACO 4ª ed. (2011), por 100 g de parte comestível.
  // Porções caseiras são atalhos; entrada em gramas permanece preferencial.
  const moreFruitRows=[[163,"Abacate cru","Frutas",96,1.2,6,8.4,6.3,"fruta","abacate fruta avocado"],[164,"Abacaxi cru","Frutas",48,0.9,12.3,0.1,1,"fruta","abacaxi abacaxi fresco fruta"],[178,"Banana-maçã crua","Frutas",87,1.8,22.3,0.1,2.6,"fruta","banana maca banana-maçã fruta"],[179,"Banana-nanica crua","Frutas",92,1.4,23.8,0.1,1.9,"fruta","banana nanica banana caturra banana d'agua fruta"],[186,"Caju cru","Frutas",43,1,10.3,0.3,1.7,"fruta","caju fruta natural"],[200,"Goiaba vermelha com casca crua","Frutas",54,1.1,13,0.4,6.2,"fruta","goiaba goiaba vermelha fruta"],[207,"Kiwi cru","Frutas",51,1.3,11.5,0.6,2.7,"fruta","kiwi fruta"],[214,"Laranja-pêra crua","Frutas",37,1,8.9,0.1,0.8,"fruta","laranja pera laranja pêra laranja fresca fruta"],[226,"Mamão papaia cru","Frutas",40,0.5,10.4,0.1,1,"fruta","mamao papaia mamão papaya fruta"],[231,"Manga Tommy Atkins crua","Frutas",51,0.9,12.8,0.2,2.1,"fruta","manga manga tommy atkins fruta"],[235,"Melancia crua","Frutas",33,0.9,8.1,null,0.1,"fruta","melancia fruta"],[239,"Morango cru","Frutas",30,0.9,6.8,0.3,1.7,"fruta","morango morangos fruta"],[243,"Pera Williams crua","Frutas",53,0.6,14,0.1,3,"fruta","pera pêra pera williams fruta"],[256,"Uva Itália crua","Frutas",53,0.7,13.6,0.2,0.9,"fruta","uva uva italia uva verde fruta"]];
  const tacoFoods=tacoRows.concat(moreFruitRows).map(([number,name,category,kcal,protein,carbs,fat,fiber,measure,aliases])=>({
    id:'taco:2011:'+number,name,category,aliases:[aliases],
    preparation:/cru|crua|com casca|banana|maçã|mamão/i.test(name)?'raw':/queijo|pão de forma|pão francês/i.test(name)?'other':'cooked',
    note:'TACO 4ª ed. (2011), alimento nº '+number+'. Composição por 100 g da parte comestível; preparo e gordura adicionada podem mudar os valores. Porções domésticas são aproximadas.'+
      (/frit|milanesa|empanad/i.test(name)?' A quantidade de óleo e o empanamento variam em casa e restaurantes.':''),
    nutrientsPer100g:{energyKcal:kcal,proteinG:protein,carbsG:carbs,fatG:fat,fiberG:fiber},
    source:{
      name:'NEPA/UNICAMP — TACO',
      reference:'Tabela TACO 4ª ed. (2011), item '+number+'; https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf',
      license:'Reprodução permitida com citação da fonte (NEPA/UNICAMP).',
    },
    portions:TACO_PORTIONS[measure].map(portion=>({...portion})),
  }));

  // Sweets with reference values and explicitly modelled recipes.
  // TBCA values are used only to guide rounded, independent estimates (not copied as official branded facts).
  const sweetFoods=[
    {
      id:'recipe:doce-amendoim-caseiro',name:'Doce de amendoim caseiro (estimativa)',category:'Doces e bolos',
      aliases:['doce de amendoim','doce de amendoim caseiro','doce amendoim','docinho de amendoim','paçoca caseira','pé de moleque caseiro','pe de moleque','pé de moça'],preparation:'cooked',
      note:'Estimativa para doce sólido de amendoim e açúcar, sem receita ou peso aferidos. A presença de leite condensado, manteiga e a proporção de açúcar podem mudar a composição. Uma unidade de 25 g é apenas um atalho; prefira pesar.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de doce de amendoim caseiro',
        assumptions:'Estimativa arredondada baseada nas referências TBCA de paçoca (494 kcal), pé-de-moleque (517 kcal) e pé de moça (514 kcal) por 100 g. Faixa ilustrativa, não aferida; receita real desconhecida.',
        low:{energyKcal:430,proteinG:10,carbsG:40,fatG:20},
        central:{energyKcal:500,proteinG:15,carbsG:52,fatG:28},
        high:{energyKcal:570,proteinG:18,carbsG:60,fatG:35}},
      source:{name:'Estimativa de receita com referências TBCA — USP/FoRC',reference:'TBCA BRC0081K (paçoca), BRC0082K (pé-de-moleque), BRC0219K (pé de moça); valores aproximados, receita não confirmada.',license:'Estimativa independente; não equivale a rótulo'},
      portions:[p('one','1 unidade estimada (aprox. 25 g)',25,0.25),p('two','2 unidades estimadas (aprox. 50 g)',50,0.5),p('100g','100 g (pesar de preferência)',100,1)],
    },
    {
      id:'taco:2011:16',name:'Bolo de chocolate simples, pronto (sem cobertura)',category:'Doces e bolos',
      aliases:['bolo chocolate','fatia bolo chocolate','bolo simples de chocolate','fatia de bolo de chocolate','bolo sem cobertura'],preparation:'cooked',
      note:'Bolo pronto de chocolate sem recheio ou cobertura — TACO item 16. Recheio, calda e cobertura devem ser adicionados separadamente.',
      nutrientsPer100g:{energyKcal:410,proteinG:6.2,carbsG:54.7,fatG:18.5,fiberG:1.4},
      source:{name:'NEPA/UNICAMP — TACO',reference:'Tabela TACO 4ª ed. (2011), item 16; https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf',license:'Reprodução com citação NEPA/UNICAMP'},
      portions:[p('slice','1 fatia aproximada (aprox. 80 g)',80),p('100g','100 g',100)],
    },
    {
      id:'recipe:brigadeiro-caseiro',name:'Brigadeiro de chocolate caseiro (estimativa)',category:'Doces e bolos',
      aliases:['brigadeiro','docinho chocolate','brigadeiro tradicional'],preparation:'cooked',
      note:'Receitas e granulado mudam a composição. Aproximação por 100 g baseada em ingredientes típicos; não é tabela oficial nem receita aferida.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de brigadeiro',
        assumptions:'Estimativa de receita tradicional com leite condensado, chocolate e manteiga, usando referências de composição. Varia conforme receita, granulados e tamanho.',
        low:{energyKcal:330,proteinG:4,carbsG:48,fatG:10},central:{energyKcal:385,proteinG:6.3,carbsG:57.8,fatG:14.6},high:{energyKcal:450,proteinG:8,carbsG:66,fatG:21}},
      source:{name:'Estimativa de receita tradicional',reference:'Referências TACO de ingredientes e TBCA BRC0190K consultada como parâmetro; não constitui ficha oficial reproduzida',license:'Estimativa independente'},
      portions:[p('one','1 docinho médio (aprox. 25 g)',25,0.25),p('100g','100 g',100,1)],
    },
    {
      id:'recipe:brigadeiro-morango',name:'Brigadeiro com morango (estimativa)',category:'Doces e bolos',
      aliases:['brigadeiro com morango','brigadeiro de morango','bombom de morango brigadeiro','brigadeiro morango'],preparation:'cooked',
      note:'Mistura ilustrativa com 80% brigadeiro de chocolate e 20% morango fresco. Bombom com cobertura de chocolate ou creme branco pode ter valores diferentes.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de brigadeiro com morango',
        assumptions:'Hipótese: 80 g de brigadeiro e 20 g de morango em cada 100 g. O recheio/cobertura real varia; cenário não substitui rótulo.',
        low:{energyKcal:260,proteinG:3.2,carbsG:39,fatG:8},central:{energyKcal:315,proteinG:5.2,carbsG:47,fatG:11.7},high:{energyKcal:390,proteinG:7,carbsG:58,fatG:18}},
      source:{name:'Estimativa de receita composta',reference:'Hipótese de receita brigadeiro e morango; ver docs/brasilian-food-catalog.md',license:'Estimativa independente'},
      portions:[p('one','1 unidade estimada (aprox. 35 g)',35,0.35),p('100g','100 g',100,1)],
    },
    {
      id:'recipe:musse-maracuja',name:'Musse de maracujá (estimativa)',category:'Sobremesas',
      aliases:['musse de maracuja','mousse de maracuja','musse maracuja','mousse maracuja','musse de maracaju','maracuja','sobremesa maracuja'],preparation:'other',
      note:'Estimativa para musse caseira de maracujá (leite condensado, creme de leite e suco de maracujá). Versões com mistura pronta ou mais creme de leite variam bastante.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de musse de maracujá',
        assumptions:'Faixa considera desde mistura pronta (ref. TBCA ~150 kcal/100 g) até receita tradicional com leite condensado e creme de leite (~230–290 kcal/100 g).',
        low:{energyKcal:150,proteinG:3.5,carbsG:21,fatG:5.3},
        central:{energyKcal:235,proteinG:4.2,carbsG:28,fatG:11.8},
        high:{energyKcal:295,proteinG:5,carbsG:34,fatG:16}},
      source:{name:'Estimativa de receita com referência TBCA — USP/FoRC',reference:'TBCA (mousse de maracujá, mistura pronta: 150 kcal/100 g) e composição típica de receita caseira com leite condensado e creme de leite.',license:'Estimativa independente; não equivale a rótulo'},
      portions:[p('small','1 taça pequena (aprox. 80 g)',80,0.8),p('medium','1 taça média (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)],
    },
    {
      id:'recipe:musse-limao',name:'Musse de limão (estimativa)',category:'Sobremesas',
      aliases:['musse de limao','mousse de limao','musse limao','mousse limao','sobremesa limao'],preparation:'other',
      note:'Estimativa para musse caseira de limão (leite condensado, creme de leite e suco de limão). Receitas com gelatina ou raspas de biscoito devem ter complementos adicionados à parte.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de musse de limão',
        assumptions:'Estimativa de receita caseira padrão com leite condensado, creme de leite e suco de limão. Faixa cobre versões mais leves e mais cremosas.',
        low:{energyKcal:180,proteinG:3.5,carbsG:22,fatG:8.5},
        central:{energyKcal:240,proteinG:4.3,carbsG:28.5,fatG:12.2},
        high:{energyKcal:300,proteinG:5.2,carbsG:35,fatG:16.5}},
      source:{name:'Estimativa de receita tradicional',reference:'Composição típica de leite condensado, creme de leite e suco de limão; receita real não aferida.',license:'Estimativa independente; não equivale a rótulo'},
      portions:[p('small','1 taça pequena (aprox. 80 g)',80,0.8),p('medium','1 taça média (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)],
    },
    {
      id:'recipe:pudim-leite-condensado',name:'Pudim de leite condensado com calda (estimativa)',category:'Sobremesas',
      aliases:['pudim','pudim de leite','pudim de leite condensado','pudim com calda','sobremesa pudim'],preparation:'cooked',
      note:'Estimativa para pudim de leite condensado tradicional com calda de açúcar caramelizada. A proporção de ovos, leite e calda muda as calorias e os açúcares.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
      estimateGramsBase:100,
      estimate:{confidence:'low',servingLabel:'100 g de pudim de leite condensado com calda',
        assumptions:'Valor central alinhado à referência TBCA de pudim de leite artesanal com calda (220 kcal, 6,0 g proteína, 36,9 g carboidratos, 5,4 g gordura por 100 g).',
        low:{energyKcal:185,proteinG:5,carbsG:30,fatG:4},
        central:{energyKcal:220,proteinG:6,carbsG:36.9,fatG:5.4},
        high:{energyKcal:275,proteinG:7.2,carbsG:44,fatG:8.5}},
      source:{name:'Estimativa com referência TBCA — USP/FoRC',reference:'TBCA (pudim de leite artesanal com calda de açúcar: 220 kcal/100 g); receita real não aferida.',license:'Estimativa independente; não equivale a rótulo'},
      portions:[p('small','1 fatia pequena (aprox. 80 g)',80,0.8),p('slice','1 fatia média (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)],
    },
  ];

  // Rótulos Growth consultados em 2026-11-15, fonte oficial por linha/sabor.
  // O catálogo registra SOMENTE o pó; líquido e acompanhamentos são itens independentes.
  // Composição por 100 g convertida linearmente da dose de 30 ou 40 g da tabela oficial.
  const GROWTH_OFFICIAL_ROWS=[{"id":"top-natural","line":"Whey Protein Concentrado (TOP)","flavor":"Natural","g":30,"k":126,"p":24,"c":3.1,"f":2,"fi":0,"url":"https://www.gsuplementos.com.br/whey-protein/","reference":"Comparativo oficial Growth: Whey Concentrado, sabor natural, porção de 30 g"},{"id":"isolate-natural","line":"Whey Protein Isolado","flavor":"Natural","g":30,"k":112,"p":27,"c":1,"f":0,"fi":0,"url":"https://www.gsuplementos.com.br/whey-protein/","reference":"Comparativo oficial Growth: Whey Isolado, sabor natural, porção de 30 g"},{"id":"hydro-natural","line":"Whey Protein Hidrolisado","flavor":"Natural","g":30,"k":115,"p":27,"c":0.6,"f":0.5,"fi":0,"url":"https://www.gsuplementos.com.br/whey-protein-hidrolisado-1kg-sabor-natural-growth-supplements-p985872"},{"id":"medium-natural","line":"Medium Whey","flavor":"Natural","g":30,"k":121,"p":17,"c":8.7,"f":2,"fi":0,"url":"https://www.gsuplementos.com.br/medium-whey-protein-1kg-growth-supplements-p986001"},{"id":"basic-natural","line":"Basic Whey","flavor":"Natural","g":30,"k":118,"p":10,"c":15,"f":2,"fi":0,"url":"https://www.gsuplementos.com.br/basic-whey-protein-1kg-natural"},{"id":"100-chocolate","line":"100% Whey Protein Concentrado","flavor":"Chocolate","g":30,"k":121,"p":21,"c":4.5,"f":2.1,"fi":0,"url":"https://www.gsuplementos.com.br/100-whey-protein-concentrado-chocolate"},{"id":"100-baunilha","line":"100% Whey Protein Concentrado","flavor":"Baunilha","g":30,"k":120,"p":21,"c":4.6,"f":2,"fi":0,"url":"https://www.gsuplementos.com.br/100-whey-protein-concentrado-baunilha"},{"id":"100-morango","line":"100% Whey Protein Concentrado","flavor":"Morango","g":30,"k":121,"p":21,"c":4.7,"f":2,"fi":0,"url":"https://www.gsuplementos.com.br/100-whey-protein-concentrado-morango"},{"id":"3w-chocolate","line":"3W Whey Protein","flavor":"Chocolate","g":30,"k":118,"p":24,"c":2.5,"f":1.3,"fi":0,"url":"https://www.gsuplementos.com.br/3-whey-protein-1kg-growth-supplements-p985944"},{"id":"zero-natural","line":"Whey Protein Zero Lactose","flavor":"Natural","g":30,"k":120,"p":23,"c":2.3,"f":2.1,"fi":0,"url":"https://www.gsuplementos.com.br/whey-protein-zero-lactose"},{"id":"daily-doce-de-leite","line":"Daily Whey","flavor":"Doce de Leite","g":40,"k":149,"p":22,"c":11,"f":1.9,"fi":0,"url":"https://www.gsuplementos.com.br/daily-whey-doce-de-leite"},{"id":"daily-baunilha","line":"Daily Whey","flavor":"Baunilha","g":40,"k":153,"p":22,"c":12,"f":1.9,"fi":0,"url":"https://www.gsuplementos.com.br/daily-whey-baunilha"},{"id":"daily-zero-chocolate","line":"Daily Whey Zero Lactose","flavor":"Chocolate","g":40,"k":172,"p":25,"c":9.6,"f":2.3,"fi":6.6,"url":"https://www.gsuplementos.com.br/daily-whey-zero-lactose-chocolate"},{"id":"daily-zero-doce-de-leite","line":"Daily Whey Zero Lactose","flavor":"Doce de Leite","g":40,"k":169,"p":24,"c":10,"f":2.2,"fi":6.4,"url":"https://www.gsuplementos.com.br/daily-whey-zero-lactose-doce-de-leite"},{"id":"gourmet-tiramisu","line":"Whey Gourmet","flavor":"Tiramisù","g":40,"k":153,"p":22,"c":12,"f":1.9,"fi":0,"url":"https://www.gsuplementos.com.br/kit-whey-gourmet-400g-e-creatina-monohidratada-250g","reference":"Tabela Whey Gourmet, sabor Tiramisù, no kit oficial da Growth, porção 40 g"},{"id":"sache-natural","line":"Whey Protein Concentrado Sachê","flavor":"Natural","g":30,"k":124,"p":24,"c":2.3,"f":2.1,"fi":0,"url":"https://www.gsuplementos.com.br/dose-whey-protein-concentrado-30gr"}];
  const growthFoods=GROWTH_OFFICIAL_ROWS.map(row=>{
    const per100=value=>Math.round(value*100/row.g*10000)/10000;
    const safeFlavor=row.flavor.toLowerCase();
    return {
      id:'growth:official:'+row.id,
      name:'Growth — '+row.line+' ('+row.flavor+')',
      category:'Suplementos',
      aliases:['growth whey','whey growth',row.line,row.flavor,'growth '+row.line+' '+row.flavor,
        ...(row.id==='top-natural'?['whey concentrado top 80','whey 80 natural']:[]),
        ...(row.id==='isolate-natural'?['whey isolado']:[]),
        ...(row.id==='hydro-natural'?['whey hidrolisado']:[])],
      preparation:'other',
      note:'Tabela nutricional oficial da Growth consultada em 15/11/2026: '+row.g+' g de pó = '+
        row.k+' kcal, '+row.p+' g proteínas, '+row.c+' g carboidratos, '+row.f+' g gorduras. '+
        'Este é o sabor '+row.flavor+'. Confira o rótulo do seu lote; água não adiciona nutrientes, leite e misturas devem ser registrados separadamente.',
      nutrientsPer100g:{
        energyKcal:per100(row.k),proteinG:per100(row.p),
        carbsG:per100(row.c),fatG:per100(row.f),fiberG:per100(row.fi)
      },
      source:{
        name:'Growth Supplements — tabela nutricional oficial',
        reference:(row.reference||'Tabela Growth de '+row.line+', '+row.flavor+', '+row.g+' g')+'; '+row.url,
        license:'Valores factuais do rótulo oficial; conferir atualizações na fonte'
      },
      portions:[
        p('dose','1 dose do rótulo ('+row.g+' g de pó)',row.g),
        p('half','½ dose ('+(row.g/2)+' g de pó)',row.g/2),
        p('100g','100 g de pó',100),
      ],
    };
  });


  // Liquid-only recipes: per millilitre from a stated serving on the cited source.
  // No implied mL-to-grams conversion; TACO coffee is explicitly approximate density.
  const LIQUID_LABELS=[{"id":"itambe-uht-desnatado","name":"Leite desnatado UHT Itambé","aliases":["leite desnatado","leite magro","leite zero gordura","itambe desnatado"],"serving":200,"kcal":65,"protein":6.8,"carbs":9.6,"fat":0,"fiber":0,"url":"https://www.itambe.com.br/portal/produto/leite-uht-desnatado-1l","brand":"Itambé — rótulo oficial","note":"Rótulo UHT Itambé, 200 ml. Este item corresponde ao leite, não ao whey; use volume real. Contém lactose."},{"id":"itambe-uht-integral","name":"Leite integral UHT Itambé","aliases":["leite integral","leite de vaca integral","itambe integral"],"serving":200,"kcal":118,"protein":6.6,"carbs":9.3,"fat":6,"fiber":0,"url":"https://www.itambe.com.br/portal/produto/leite-uht-integral-1l","brand":"Itambé — rótulo oficial","note":"Rótulo UHT Itambé, 200 ml. Este item corresponde ao leite, não ao whey; use volume real. Contém lactose."},{"id":"cafe-coado-sem-acucar","name":"Café coado, sem açúcar (referência TACO)","aliases":["cafe","café","cafe preto","café preto","cafe sem acucar","café sem açúcar","cafe puro","café coado"],"serving":100,"kcal":9,"protein":0.7,"carbs":1.5,"fat":0.1,"fiber":null,"url":"https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf","brand":"NEPA/UNICAMP — TACO (aproximação por ml)","note":"TACO nº 471: infusão de café 10% sem açúcar, por 100 g. Para facilitar lançamento em ml, adota-se densidade aproximada 1 g/ml, não aferida; preparo mais fraco/forte altera os valores. Açúcar e leite devem ser adicionados separadamente."},{"id":"monster-zero-sugar-473ml","name":"Monster Energy Zero Sugar, lata 473 ml","aliases":["monster zero","monster 0","monster zero sugar","monster preto zero","energético zero"],"serving":200,"kcal":3,"protein":0,"carbs":1.4,"fat":0,"fiber":0,"url":"https://www.paodeacucar.com/produto/1623422/energetico-zero-acucar-monster-lata-473ml","brand":"Tabela do varejista Pão de Açúcar","note":"Monster Zero Sugar 473 ml (não é Ultra White). Tabela do varejista por 200 ml: 3 kcal, 1,4 g carboidratos, sem quantidades significativas de proteína, gordura e fibras. Confira o rótulo da sua lata, pois fórmulas podem variar."},{"id":"monster-ultra-white-473ml","name":"Monster Energy Zero Ultra White, lata 473 ml","aliases":["monster ultra","monster ultra white","monster branco","monster 0 white","monster zero ultra","energetico monster branco"],"serving":473,"kcal":14,"protein":null,"carbs":null,"fat":null,"fiber":null,"url":"https://www.monsterenergy.com/pt-br/energy-drinks/monster-ultra/monster-energy-zero-ultra/","brand":"Monster Energy — página oficial","note":"Marca informa 14 kcal e 0 g de açúcares totais por lata. O site não informa macros completos: proteínas, carboidratos, gorduras e fibras ficam desconhecidos, não zero. Confirmar com rótulo se necessário."},{"id":"starbucks-frappuccino-classico-280ml","name":"Starbucks Frappuccino Clássico / Cappuccino, garrafa 280 ml","aliases":["starbucks","starbucks cappuccino","starbucks classico","frappuccino classico","cappuccino garrafa","cafe gelado starbucks","capuccino starbucks"],"serving":280,"kcal":171,"protein":6.4,"carbs":29,"fat":3,"fiber":null,"url":"https://www.sondadelivery.com.br","brand":"Tabela de varejo Brasil (Starbucks RTD 280 ml)","note":"Bebida láctea pronta para beber em garrafa de 280 ml vendida no Brasil: 171 kcal, 29 g carboidratos (28 g açúcares totais), 6,4 g proteínas e 3,0 g gorduras totais. Fibra não informada na fonte consultada."},{"id":"starbucks-frappuccino-caramelo-280ml","name":"Starbucks Frappuccino Caramelo, garrafa 280 ml","aliases":["starbucks caramelo","frappuccino caramelo","cappuccino caramelo garrafa","cafe caramelo starbucks","capuccino caramelo starbucks"],"serving":280,"kcal":175,"protein":6.4,"carbs":30,"fat":3,"fiber":null,"url":"https://www.sondadelivery.com.br","brand":"Tabela de varejo Brasil (Starbucks RTD 280 ml)","note":"Bebida láctea pronta para beber em garrafa de 280 ml vendida no Brasil: 175 kcal, 30 g carboidratos (28 g açúcares totais), 6,4 g proteínas e 3,0 g gorduras totais. Fibra não informada na fonte consultada."},{"id":"starbucks-frappuccino-mocha-280ml","name":"Starbucks Frappuccino Mocha / Chocolate, garrafa 280 ml","aliases":["starbucks mocha","frappuccino mocha","starbucks chocolate","cappuccino mocha garrafa","capuccino chocolate starbucks"],"serving":280,"kcal":172,"protein":6.1,"carbs":29,"fat":3.2,"fiber":null,"url":"https://www.zaffari.com.br","brand":"Tabela de varejo Brasil (Starbucks RTD 280 ml)","note":"Bebida láctea pronta para beber em garrafa de 280 ml vendida no Brasil: 172 kcal, 29 g carboidratos (27 g açúcares totais), 6,1 g proteínas e 3,2 g gorduras totais. Fibra não informada na fonte consultada."}];
  const drinkFoods=LIQUID_LABELS.map(row=>{
    const perMl=value=>value==null?null:Math.round(value/row.serving*10000000)/10000000;
    return {
      id:'drink:'+row.id,name:row.name,category:'Bebidas e leite',
      aliases:row.aliases,preparation:'other',
      note:row.note,
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
      nutrientsPerMl:{
        energyKcal:perMl(row.kcal),proteinG:perMl(row.protein),
        carbsG:perMl(row.carbs),fatG:perMl(row.fat),fiberG:perMl(row.fiber)
      },
      source:{name:row.brand,reference:'Informação por '+row.serving+' ml; '+row.url,
        license:'Informação de referência do rótulo/página, consultar a fonte'},
      portions:[
        p('serving',row.serving+' ml',null),
        p('half',(row.serving/2)+' ml',null),
        p('100ml','100 ml',null)
      ]
    };
  });


  // TBCA references are per 100 g of a described preparation, not restaurant-labelled facts.
  // Household pieces and spoon weights are optional heuristics, not measured portions.
  const PARTY_FOOD_ROWS=[
    ['BRC0100F','Mini coxinha de frango frita (salgado de festa)','Salgados e lanches',
      ['mini coxinha','minicoxinha','mini-coxinha','coxinha pequena','coxinha de festa','salgadinho de festa','coxinha frango'],273,9.61,34.5,11.8,4.97,
      [p('one','1 mini coxinha estimada (aprox. 20 g)',20),p('five','5 mini coxinhas estimadas (aprox. 100 g)',100),p('100g','100 g preparados',100)]],
    ['BRC0474F','Nuggets de frango fritos (óleo)','Empanados',
      ['nuggets','nugget','nuguets','frango empanado','nuggets fritos'],339,15.4,24.7,20.3,1.95,
      [p('one','1 unidade estimada (aprox. 25 g)',25),p('four','4 unidades estimadas (aprox. 100 g)',100),p('100g','100 g preparados',100)]],
    ['BRC0475F','Nuggets de frango assados (sem óleo)','Empanados',
      ['nuggets assado','nugget forno','nuggets air fryer'],303,18.5,29.7,12.8,2.34,
      [p('one','1 unidade estimada (aprox. 25 g)',25),p('four','4 unidades estimadas (aprox. 100 g)',100),p('100g','100 g preparados',100)]],
    ['BRC0898F','Linguiça calabresa frita','Porções e petiscos',
      ['calabresa','calabresa fatiada','linguiça calabresa','linguica calabresa'],325,14.9,3.33,26.6,0.67,
      [p('small','Porção estimada (aprox. 80 g)',80),p('medium','Porção estimada (aprox. 150 g)',150),p('100g','100 g preparados',100)]],
    ['BRC0941F','Bacon frito','Porções e petiscos',
      ['bacon','bacon frito','bacon crocante','toucinho defumado'],655,26,1.06,61.2,0.43,
      [p('spoon','1 colher estimada (aprox. 15 g)',15),p('medium','Porção estimada (aprox. 50 g)',50),p('100g','100 g preparados',100)]],
    ['BRC0137G','Molho de requeijão com cheddar','Molhos e adicionais',
      ['cheddar','molho cheddar','cheddar cremoso','molho de queijo'],330,15.1,3.05,28.6,0,
      [p('spoon','1 colher de sopa rasa (aprox. 15 g)',15),p('full','1 colher de sopa cheia (aprox. 30 g)',30),p('100g','100 g de molho',100)]],
    ['BRC0090G','Queijo cheddar','Queijos',
      ['cheddar queijo','queijo cheddar','cheddar fatia'],404,22.9,3.09,33.3,0,
      [p('slice','1 fatia estimada (aprox. 30 g)',30),p('100g','100 g de queijo',100)]],
    ['BRC0242A','Cachorro-quente tradicional (molho, milho, ervilha e batata palha)','Salgados e lanches',
      ['cachorro quente','cachorro-quente','hot dog','hotdog','dogao','cachorro quente completo','salsicha no pao'],204,7.46,26.3,8.33,null,
      [p('one','1 unidade estimada (aprox. 150 g)',150),p('large','1 unidade grande (aprox. 220 g)',220),p('100g','100 g preparados',100)]],
    ['BRC0240A','Cachorro-quente simples (pão de leite, salsicha, catchup, mostarda e maionese)','Salgados e lanches',
      ['cachorro quente simples','hot dog simples','cachorro-quente maionese','cachorro quente maionese'],225,6.87,13.3,16.4,null,
      [p('one','1 unidade estimada (aprox. 130 g)',130),p('100g','100 g preparados',100)]]
  ];
  const partyFoods=PARTY_FOOD_ROWS.map(([code,name,category,aliases,kcal,protein,carbs,fat,fiber,portions])=>({
    id:'tbca:'+code,name,category,aliases,preparation:'cooked',
    note:'Composição de referência TBCA por 100 g; marca, fritura e receita da lanchonete podem variar. Quantidades por unidade e porção não foram pesadas.',
    nutrientsPer100g:{energyKcal:kcal,proteinG:protein,carbsG:carbs,fatG:fat,fiberG:fiber},
    source:{
      name:'TBCA — USP/FoRC',
      reference:'TBCA '+code+'; https://www.tbca.net.br/base-dados-en/int_food_composition.php?cod_produto='+code,
      license:'Referência nutricional TBCA; consultar a fonte original'
    },
    portions
  }));

  // Helper para receitas/estimativas por 100 g com faixa low/central/high explícita.
  const estFood = (slug, name, category, aliases, preparation, note, assumptions, refName, refText, low, central, high, portions) => ({
    id:'recipe:'+slug,name,category,aliases,preparation,note,
    nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
    estimateGramsBase:100,
    estimate:{confidence:'low',servingLabel:'100 g de '+name.replace(/\s*\(estimativa\)$/i,'').toLowerCase(),assumptions,low,central,high},
    source:{name:refName,reference:refText,license:'Estimativa independente; não equivale a rótulo'},
    portions,
  });

  // Cardápio de cafeterias (Starbucks, Mr. Black Café e redes comuns) — estimativas com faixa explícita.
  // Densidade aproximada de 1 g/ml nas bebidas quando não há tabela oficial pública no Brasil.
  const cafeMenuFoods=[
    estFood('torta-red-velvet-starbucks','Torta / Bolo Red Velvet (padrão Starbucks — estimativa)','Doces e bolos',
      ['red velvet','torta red velvet','bolo red velvet','fatia red velvet','starbucks','red velvet starbucks','bolo vermelho cream cheese'],
      'other','Estimativa para fatia de bolo/torta Red Velvet com recheio e cobertura espessa de cream cheese (padrão de cafeteria tipo Starbucks). A Starbucks Brasil não publica tabela nutricional aberta para bolos de vitrine; açúcar e peso real da fatia alteram bastante o total.',
      'Faixa comercial de bolo Red Velvet com cobertura de cream cheese (~340–430 kcal/100 g).',
      'Estimativa de referência de confeitaria','Referências comerciais de Red Velvet com cream cheese frosting; não equivale a ficha técnica oficial Starbucks Brasil.',
      {energyKcal:340,proteinG:3,carbsG:42,fatG:16},{energyKcal:385,proteinG:3.8,carbsG:48,fatG:19.5},{energyKcal:430,proteinG:4.6,carbsG:54,fatG:23.5},
      [p('slice','1 fatia padrão cafeteria (aprox. 140 g)',140,1.4),p('small','½ fatia / pequena (aprox. 70 g)',70,0.7),p('large','1 fatia grande (aprox. 180 g)',180,1.8),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('cappuccino-pistache-mr-black','Cappuccino / Blackccino de pistache (padrão Mr. Black — estimativa)','Bebidas e leite',
      ['cappuccino pistache','capuccino pistache','blackccino pistache','mr black','mr. black','mr black cafe','pistache','cafe pistache'],
      'other','Estimativa para bebida cremosa/gelada de pistache padrão Mr. Black Café (espresso, leite, base de baunilha, creme de pistache e cobertura de chantilly). A rede não disponibiliza tabela nutricional oficial pública. Adota-se densidade aproximada de 1 g/ml para lançar por copo.',
      'Faixa estimada para copo de 300 ml (~285–456 kcal) conforme leite, pasta de pistache e chantilly.',
      'Estimativa de referência de cafeteria','Perfil típico de ingredientes divulgados em cardápios de cafeteria (Mr. Black Café); não aferido em laboratório.',
      {energyKcal:95,proteinG:2.2,carbsG:12,fatG:4.2},{energyKcal:122,proteinG:2.8,carbsG:15,fatG:5.6},{energyKcal:152,proteinG:3.5,carbsG:18.5,fatG:7.3},
      [p('cup','1 copo médio (aprox. 300 ml)',300,3),p('small','1 copo pequeno (aprox. 200 ml)',200,2),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-tradicional-cafeteria','Cappuccino tradicional de cafeteria (leite integral — estimativa)','Bebidas e leite',
      ['cappuccino','capuccino','cappuccino tradicional','capuccino tradicional','cappuccino classico','cappuccino quente','starbucks cappuccino quente','cafe com leite espumado'],
      'other','Estimativa para cappuccino tradicional de cafeteria (espresso, leite vaporizado e espuma, sem açúcar adicionado). Se usar leite desnatado ou adicionar açúcar/xarope, os valores mudam. Densidade aproximada de 1 g/ml.',
      'Baseada no padrão de espresso + leite integral vaporizado com espuma (Starbucks Grande ~140 kcal em ~350–400 ml com espuma).',
      'Estimativa de referência de cafeteria','Padrão típico de redes de cafeteria (Starbucks e similares); não aferido em balcão.',
      {energyKcal:42,proteinG:2.2,carbsG:3.6,fatG:2},{energyKcal:55,proteinG:2.8,carbsG:4.7,fatG:2.7},{energyKcal:70,proteinG:3.4,carbsG:6,fatG:3.6},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-italiano-cafeteria','Cappuccino italiano cremoso (chocolate e canela — estimativa)','Bebidas e leite',
      ['cappuccino italiano','capuccino italiano','cappuccino cremoso','capuccino cremoso','cappuccino canela','mr black cappuccino','cafe chocolate canela'],
      'other','Estimativa para cappuccino italiano/cremoso típico de redes brasileiras (espresso, leite, chocolate em pó e canela, levemente adoçado). Densidade aproximada de 1 g/ml.',
      'Faixa considerando mistura de leite, cacau/chocolate em pó e açúcar variável entre redes.',
      'Estimativa de referência de cafeteria','Receita típica de cappuccino italiano/cremoso de cafeteria brasileira; não aferida.',
      {energyKcal:65,proteinG:2.4,carbsG:8.8,fatG:2.2},{energyKcal:82,proteinG:3,carbsG:11.2,fatG:2.9},{energyKcal:102,proteinG:3.7,carbsG:14,fatG:3.8},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-baunilha-cafeteria','Cappuccino de baunilha de cafeteria (estimativa)','Bebidas e leite',
      ['cappuccino baunilha','capuccino baunilha','cappuccino vanilla','vanilla latte','starbucks baunilha','cafe baunilha'],
      'other','Estimativa para cappuccino sabor baunilha de redes (espresso, leite vaporizado e xarope/base de baunilha). Chantilly e açúcar extra não incluídos. Densidade aproximada de 1 g/ml.',
      'Faixa baseada em cappuccino médio com ~15–25 ml de xarope de baunilha por copo.',
      'Estimativa de referência de cafeteria','Perfil médio de bebidas saborizadas de baunilha em redes de cafeteria; não aferido.',
      {energyKcal:68,proteinG:2.2,carbsG:9.5,fatG:2.2},{energyKcal:85,proteinG:2.8,carbsG:12,fatG:2.8},{energyKcal:105,proteinG:3.4,carbsG:15,fatG:3.6},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-caramelo-cafeteria','Cappuccino de caramelo de cafeteria (estimativa)','Bebidas e leite',
      ['cappuccino caramelo','capuccino caramelo','caramel cappuccino','caramel macchiato','starbucks caramelo','cafe caramelo'],
      'other','Estimativa para cappuccino sabor caramelo de redes (espresso, leite vaporizado e calda/xarope de caramelo). Cobertura de chantilly altera significativamente as calorias. Densidade aproximada de 1 g/ml.',
      'Faixa baseada em cappuccino médio com calda/xarope de caramelo comercial.',
      'Estimativa de referência de cafeteria','Perfil médio de bebidas saborizadas de caramelo em redes de cafeteria; não aferido.',
      {energyKcal:74,proteinG:2.2,carbsG:11,fatG:2.2},{energyKcal:94,proteinG:2.8,carbsG:14,fatG:2.9},{energyKcal:118,proteinG:3.4,carbsG:17.5,fatG:3.9},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-avela-cafeteria','Cappuccino de avelã de cafeteria (estimativa)','Bebidas e leite',
      ['cappuccino avela','cappuccino avelã','capuccino avela','capuccino avelã','cappuccino nutella','hazelnut cappuccino','cafe avela'],
      'other','Estimativa para cappuccino sabor avelã de redes (espresso, leite e xarope ou creme de avelã). Versões com borda de creme de avelã/chantilly ficam próximas à faixa alta ou acima. Densidade aproximada de 1 g/ml.',
      'Faixa considerando xarope ou porção moderada de creme de avelã em bebida láctea.',
      'Estimativa de referência de cafeteria','Perfil médio de cappuccinos de avelã em cafeterias comerciais; não aferido.',
      {energyKcal:76,proteinG:2.2,carbsG:10.5,fatG:2.8},{energyKcal:96,proteinG:2.9,carbsG:13,fatG:3.6},{energyKcal:120,proteinG:3.6,carbsG:16,fatG:4.8},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-mocha-chocolate-cafeteria','Cappuccino mocha / chocolate de cafeteria (estimativa)','Bebidas e leite',
      ['cappuccino mocha','capuccino mocha','cappuccino chocolate','capuccino chocolate','mocha','cafe mocha','mocaccino','moccacino'],
      'other','Estimativa para cappuccino mocha/chocolate de redes (espresso, leite vaporizado e calda de chocolate, sem chantilly). Densidade aproximada de 1 g/ml.',
      'Faixa baseada em bebidas mocha médias sem chantilly adicional.',
      'Estimativa de referência de cafeteria','Perfil médio de mocha/cappuccino de chocolate em redes de cafeteria; não aferido.',
      {energyKcal:72,proteinG:2.4,carbsG:10.2,fatG:2.3},{energyKcal:92,proteinG:3,carbsG:13,fatG:3.1},{energyKcal:115,proteinG:3.7,carbsG:16.2,fatG:4.2},
      [p('small','1 xícara pequena (aprox. 180 ml)',180,1.8),p('cup','1 copo médio (aprox. 300 ml)',300,3),p('large','1 copo grande (aprox. 400 ml)',400,4),p('100ml','100 ml (aprox. 100 g)',100,1)]),
    estFood('cappuccino-gelado-iced-cafeteria','Cappuccino gelado / Iced cappuccino (sem chantilly — estimativa)','Bebidas e leite',
      ['cappuccino gelado','capuccino gelado','iced cappuccino','iced latte','cafe gelado','blackccino tradicional'],
      'other','Estimativa para cappuccino gelado simples (espresso, leite, gelo e leve toque de açúcar/baunilha, sem chantilly). Com chantilly e caldas, prefira a faixa alta ou lance a cobertura à parte. Densidade aproximada de 1 g/ml.',
      'Volume inclui parte de gelo; densidade aproximada para estimativa de copo.',
      'Estimativa de referência de cafeteria','Perfil médio de cappuccino/latte gelado simples em redes de cafeteria; não aferido.',
      {energyKcal:45,proteinG:1.9,carbsG:5.5,fatG:1.6},{energyKcal:60,proteinG:2.4,carbsG:7.6,fatG:2.2},{energyKcal:78,proteinG:3,carbsG:10.2,fatG:3},
      [p('small','1 copo pequeno (aprox. 250 ml)',250,2.5),p('cup','1 copo médio (aprox. 350 ml)',350,3.5),p('large','1 copo grande (aprox. 450 ml)',450,4.5),p('100ml','100 ml (aprox. 100 g)',100,1)]),
  ];

  // Doces e acompanhamentos típicos de Natal e Ano Novo (estimativas por 100 g).
  const holidaySweetFoods=[
    estFood('panetone-frutas','Panetone tradicional de frutas cristalizadas (estimativa)','Doces e bolos',
      ['panetone','panettone','panetone de frutas','panetone natal','doce de natal','natal'],
      'cooked','Estimativa para panetone tradicional com frutas cristalizadas e uvas-passas. Versões trufadas ou com cobertura elevam bastante calorias e gorduras.',
      'Faixa baseada em panetones comerciais e caseiros tradicionais (~330–370 kcal/100 g).',
      'Estimativa de referência','Referências médias de panetones tradicionais comercializados no Brasil; marca/receita não aferida.',
      {energyKcal:310,proteinG:6,carbsG:48,fatG:10},{energyKcal:350,proteinG:7,carbsG:53,fatG:12},{energyKcal:390,proteinG:8,carbsG:58,fatG:15},
      [p('slice','1 fatia (aprox. 80 g)',80,0.8),p('small','½ fatia (aprox. 40 g)',40,0.4),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('chocotone','Chocotone com gotas de chocolate (estimativa)','Doces e bolos',
      ['chocotone','panetone chocolate','panetone com gotas','doce de natal','natal'],
      'cooked','Estimativa para chocotone tradicional com gotas de chocolate (sem recheio trufado). Para chocotone recheado, registre recheio à parte ou considere a faixa alta.',
      'Faixa baseada em chocotones tradicionais com gotas (ref. TBCA BRC0071A ~413 kcal/100 g para massa similar com gotas).',
      'Estimativa com referência TBCA — USP/FoRC','TBCA BRC0071A e médias de chocotones tradicionais; não equivale a rótulo de marca específica.',
      {energyKcal:360,proteinG:6,carbsG:50,fatG:15},{energyKcal:410,proteinG:7,carbsG:55,fatG:18},{energyKcal:470,proteinG:8,carbsG:60,fatG:23},
      [p('slice','1 fatia (aprox. 80 g)',80,0.8),p('small','½ fatia (aprox. 40 g)',40,0.4),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('rabanada-frita','Rabanada tradicional frita (estimativa)','Doces e bolos',
      ['rabanada','rabanada frita','rabanada de natal','doce de natal','ano novo','natal'],
      'cooked','Estimativa para rabanada de pão embebido em leite, ovo, frita em óleo e passada em açúcar e canela. Absorção de óleo varia muito por preparo.',
      'Valor central próximo à referência TBCA BRC0436A (~314 kcal/100 g para rabanada frita em óleo de soja).',
      'Estimativa com referência TBCA — USP/FoRC','TBCA BRC0436A (rabanada de pão francês, leite, ovo, açúcar, frita em óleo).',
      {energyKcal:255,proteinG:5.5,carbsG:34,fatG:10},{energyKcal:314,proteinG:6.8,carbsG:40,fatG:14},{energyKcal:380,proteinG:8,carbsG:46,fatG:19},
      [p('one','1 fatia média (aprox. 60 g)',60,0.6),p('two','2 fatias médias (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('rabanada-assada','Rabanada assada / Air Fryer (estimativa)','Doces e bolos',
      ['rabanada assada','rabanada air fryer','rabanada forno','rabanada fit','doce de natal'],
      'cooked','Estimativa para rabanada assada no forno ou Air Fryer (sem imersão em óleo), com açúcar e canela na finalização.',
      'Redução de gordura adicionada em comparação à versão frita.',
      'Estimativa de receita','Comparativo a partir da receita de rabanada tradicional sem óleo de imersão.',
      {energyKcal:180,proteinG:6,carbsG:30,fatG:3.5},{energyKcal:225,proteinG:7,carbsG:37,fatG:5.5},{energyKcal:275,proteinG:8,carbsG:44,fatG:8},
      [p('one','1 fatia média (aprox. 60 g)',60,0.6),p('two','2 fatias médias (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('pave-chocolate','Pavê de chocolate com biscoito (estimativa)','Sobremesas',
      ['pave','pavê','pave de chocolate','pavê de chocolate','doce de natal','sobremesa ano novo','natal'],
      'other','Estimativa para pavê tradicional de camadas de biscoito maisena/champanhe com creme de leite condensado e chocolate.',
      'Receita varia conforme quantidade de creme de leite, chocolate meio amargo/ao leite e biscoitos.',
      'Estimativa de receita tradicional','Composição típica de pavê caseiro; não aferida.',
      {energyKcal:240,proteinG:4,carbsG:30,fatG:11},{energyKcal:295,proteinG:5.2,carbsG:36,fatG:14.5},{energyKcal:360,proteinG:6.5,carbsG:42,fatG:19},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('manjar-coco','Manjar de coco com calda de ameixa (estimativa)','Sobremesas',
      ['manjar','manjar de coco','manjar branco','calda de ameixa','doce ano novo','ano novo','natal'],
      'cooked','Estimativa para manjar branco de leite de coco, leite, amido de milho e calda de ameixa.',
      'Açúcar na calda e teor de gordura do leite de coco alteram os valores.',
      'Estimativa de receita tradicional','Composição típica de manjar de coco caseiro com calda de ameixa.',
      {energyKcal:150,proteinG:2.5,carbsG:24,fatG:4.5},{energyKcal:190,proteinG:3.2,carbsG:30,fatG:6.5},{energyKcal:240,proteinG:4,carbsG:36,fatG:9},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('large','1 fatia grande (aprox. 150 g)',150,1.5),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('torta-holandesa','Torta holandesa (estimativa)','Sobremesas',
      ['torta holandesa','torta de natal','sobremesa natal','ano novo'],
      'other','Estimativa para torta holandesa com base de biscoito, creme de manteiga/creme de leite e ganache de chocolate.',
      'Alta densidade calórica pela combinação de manteiga, creme de leite e ganache.',
      'Estimativa de receita tradicional','Composição típica de confeitaria brasileira; receita não aferida.',
      {energyKcal:310,proteinG:3.5,carbsG:28,fatG:20},{energyKcal:365,proteinG:4.5,carbsG:34,fatG:24},{energyKcal:425,proteinG:5.5,carbsG:40,fatG:29},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('small','1 fatia pequena (aprox. 70 g)',70,0.7),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('torta-limao','Torta de limão (estimativa)','Sobremesas',
      ['torta de limao','torta limao','torta natal','sobremesa natal'],
      'other','Estimativa para torta de limão com base de biscoito, recheio de leite condensado e cobertura de merengue ou chantilly.',
      'Espessura da base e tipo de cobertura variam bastante.',
      'Estimativa de receita tradicional','Composição típica de confeitaria brasileira; receita não aferida.',
      {energyKcal:255,proteinG:4,carbsG:34,fatG:11},{energyKcal:305,proteinG:4.8,carbsG:40,fatG:14},{energyKcal:360,proteinG:5.5,carbsG:46,fatG:18},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('small','1 fatia pequena (aprox. 70 g)',70,0.7),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('frutas-cristalizadas','Frutas cristalizadas (estimativa)','Doces e bolos',
      ['frutas cristalizadas','fruta cristalizada','ceia natal','natal'],
      'other','Frutas cristalizadas comuns na ceia de Natal e em bolos festivos; ricas em açúcar.',
      'Referência média de frutas cristalizadas comerciais.',
      'Estimativa de referência','Média de rótulos comerciais de frutas cristalizadas.',
      {energyKcal:285,proteinG:0.5,carbsG:70,fatG:0.2},{energyKcal:320,proteinG:0.8,carbsG:78,fatG:0.4},{energyKcal:355,proteinG:1.2,carbsG:86,fatG:0.8},
      [p('spoon','1 colher de sopa (aprox. 20 g)',20,0.2),p('medium','1 porção pequena (aprox. 50 g)',50,0.5),p('100g','100 g',100,1)]),
    estFood('farofa-natal','Farofa de Natal (com bacon e passas — estimativa)','Acompanhamentos',
      ['farofa de natal','farofa natalina','farofa com passas','farofa com bacon','ceia natal','ano novo','natal'],
      'cooked','Estimativa para farofa de mandioca temperada com manteiga/óleo, bacon e uvas-passas.',
      'Manteiga e bacon adicionais elevam gorduras; passas aumentam carboidratos.',
      'Estimativa de receita composta','Referência de farofa temperada TACO acrescida de bacon e uvas-passas.',
      {energyKcal:340,proteinG:3.5,carbsG:58,fatG:10},{energyKcal:395,proteinG:4.8,carbsG:64,fatG:13.5},{energyKcal:455,proteinG:6,carbsG:70,fatG:18},
      [p('spoon','1 colher de sopa (aprox. 20 g)',20,0.2),p('two','2 colheres de sopa (aprox. 40 g)',40,0.4),p('100g','100 g preparados',100,1)]),
    estFood('beijinho-coco','Beijinho de coco caseiro (estimativa)','Doces e bolos',
      ['beijinho','beijinho de coco','docinho de coco','docinho festa','festa'],
      'cooked','Estimativa para beijinho tradicional de leite condensado, coco ralado e manteiga.',
      'Receita e cobertura de açúcar cristal ou coco alteram os valores.',
      'Estimativa de receita tradicional','Composição típica de beijinho caseiro; não aferida.',
      {energyKcal:330,proteinG:4,carbsG:48,fatG:12},{energyKcal:385,proteinG:5.5,carbsG:54,fatG:16},{energyKcal:445,proteinG:7,carbsG:60,fatG:21},
      [p('one','1 docinho médio (aprox. 25 g)',25,0.25),p('two','2 docinhos (aprox. 50 g)',50,0.5),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('cajuzinho','Cajuzinho caseiro (estimativa)','Doces e bolos',
      ['cajuzinho','docinho amendoim','docinho festa','festa'],
      'cooked','Estimativa para cajuzinho tradicional de leite condensado, amendoim moído e chocolate em pó.',
      'O amendoim eleva proteínas e gorduras em comparação ao brigadeiro simples.',
      'Estimativa de receita tradicional','Composição típica de cajuzinho caseiro; não aferida.',
      {energyKcal:360,proteinG:8,carbsG:44,fatG:16},{energyKcal:415,proteinG:10,carbsG:50,fatG:19.5},{energyKcal:475,proteinG:12.5,carbsG:56,fatG:24},
      [p('one','1 docinho médio (aprox. 25 g)',25,0.25),p('two','2 docinhos (aprox. 50 g)',50,0.5),p('100g','100 g (pesar de preferência)',100,1)]),
  ];

  // Comidas comuns de lanche / fast food / "besteira" (estimativas explícitas).
  const junkFoods=[
    estFood('hamburguer-x-burguer','Hambúrguer / X-burguer (pão, carne e queijo — estimativa)','Salgados e lanches',
      ['hamburguer','hambúrguer','x-burguer','x burguer','x-burger','x burger','cheeseburger','lanche','besteira','fast food'],
      'cooked','Estimativa para X-burguer simples de lanchonete/fast food (pão, hambúrguer bovino e queijo). Adicionais como bacon, maionese e molhos alteram bastante o valor.',
      'Referência média de cheeseburger bovino (TBCA BRC0863A ~267 kcal/100 g).',
      'Estimativa com referência TBCA — USP/FoRC','TBCA BRC0863A (cheeseburger) e médias de lanchonete.',
      {energyKcal:230,proteinG:11,carbsG:22,fatG:10},{energyKcal:267,proteinG:13.5,carbsG:26,fatG:12},{energyKcal:320,proteinG:16,carbsG:30,fatG:16},
      [p('one','1 unidade média (aprox. 160 g)',160,1.6),p('large','1 artesanal grande (aprox. 250 g)',250,2.5),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('x-tudo','X-tudo de lanchonete (estimativa)','Salgados e lanches',
      ['x-tudo','xtudo','x tudo','hamburguer completo','lanche completo','podrao','besteira'],
      'cooked','Estimativa para X-tudo completo (pão, carne, queijo, presunto, ovo, bacon, salada e molhos). Peso e ingredientes variam muito entre lanchonetes.',
      'Faixa ampla porque cada lanchonete usa quantidades diferentes de bacon, presunto, queijo e maionese.',
      'Estimativa de receita composta','Composição típica de X-tudo brasileiro; não aferida.',
      {energyKcal:240,proteinG:12,carbsG:17,fatG:13},{energyKcal:285,proteinG:14.5,carbsG:20,fatG:16.5},{energyKcal:340,proteinG:17,carbsG:24,fatG:21},
      [p('one','1 lanche médio (aprox. 300 g)',300,3),p('large','1 lanche grande (aprox. 420 g)',420,4.2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('pizza-mucarela','Pizza de muçarela (estimativa)','Salgados e lanches',
      ['pizza','pizza mucarela','pizza mussarela','pizza de queijo','fatia de pizza','besteira'],
      'cooked','Estimativa para pizza tradicional de muçarela com molho de tomate. Borda recheada deve ser considerada à parte.',
      'Média de pizzarias brasileiras e tabelas de referência.',
      'Estimativa de referência','Média de receitas de pizza tradicional de muçarela; não aferida.',
      {energyKcal:235,proteinG:10,carbsG:26,fatG:9.5},{energyKcal:275,proteinG:12,carbsG:30,fatG:12},{energyKcal:320,proteinG:14,carbsG:34,fatG:15},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('two','2 fatias (aprox. 200 g)',200,2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('pizza-calabresa','Pizza de calabresa (estimativa)','Salgados e lanches',
      ['pizza calabresa','pizza de calabresa','fatia pizza calabresa','besteira'],
      'cooked','Estimativa para pizza de calabresa com molho, cebola e opcionalmente muçarela.',
      'Gordura da calabresa e presença de queijo elevam a faixa superior.',
      'Estimativa de referência','Média de receitas de pizza de calabresa; não aferida.',
      {energyKcal:245,proteinG:10.5,carbsG:26,fatG:11},{energyKcal:290,proteinG:12.5,carbsG:30,fatG:13.5},{energyKcal:345,proteinG:15,carbsG:34,fatG:17.5},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('two','2 fatias (aprox. 200 g)',200,2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('pizza-frango-catupiry','Pizza de frango com catupiry (estimativa)','Salgados e lanches',
      ['pizza frango catupiry','pizza de frango','frango com requeijao','besteira'],
      'cooked','Estimativa para pizza de frango desfiado com requeijão cremoso tipo catupiry.',
      'Proporção de frango e requeijão muda proteína e gorduras.',
      'Estimativa de referência','Média de pizzarias brasileiras; receita não aferida.',
      {energyKcal:225,proteinG:12,carbsG:25,fatG:8.5},{energyKcal:265,proteinG:14,carbsG:28,fatG:11},{energyKcal:315,proteinG:16.5,carbsG:32,fatG:14.5},
      [p('slice','1 fatia média (aprox. 100 g)',100,1),p('two','2 fatias (aprox. 200 g)',200,2),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('pastel-queijo','Pastel de queijo frito (estimativa)','Salgados e lanches',
      ['pastel','pastel de queijo','pastel queijo','pastel frito','besteira','salgado'],
      'cooked','Estimativa para pastel de feira recheado com queijo muçarela, frito em óleo.',
      'Tamanho e absorção de óleo na fritura geram ampla variação.',
      'Estimativa de referência','Comparativo com pastel de carne frito TACO e médias de queijo.',
      {energyKcal:310,proteinG:9,carbsG:34,fatG:15},{energyKcal:370,proteinG:11.5,carbsG:40,fatG:18.5},{energyKcal:435,proteinG:14,carbsG:46,fatG:23},
      [p('one','1 unidade média (aprox. 100 g)',100,1),p('large','1 pastel grande de feira (aprox. 150 g)',150,1.5),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('esfirra-carne','Esfirra de carne assada (estimativa)','Salgados e lanches',
      ['esfirra','esfiha','esfirra de carne','esfiha de carne','besteira','salgado'],
      'cooked','Estimativa para esfirra aberta ou fechada de carne moída assada.',
      'Massa mais fina ou recheio mais gorduroso deslocam os extremos.',
      'Estimativa de referência','Média de esfirras assadas comerciais e caseiras.',
      {energyKcal:225,proteinG:9.5,carbsG:28,fatG:8},{energyKcal:270,proteinG:11.5,carbsG:33,fatG:10.5},{energyKcal:320,proteinG:14,carbsG:38,fatG:13.5},
      [p('one','1 unidade média (aprox. 80 g)',80,0.8),p('two','2 unidades (aprox. 160 g)',160,1.6),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('misto-quente','Misto-quente na chapa (estimativa)','Salgados e lanches',
      ['misto quente','misto-quente','pao na chapa queijo presunto','lanche'],
      'cooked','Estimativa para misto-quente feito com 2 fatias de pão de forma, presunto, queijo muçarela e manteiga/margarina fina.',
      'Manteiga/margarina extra na chapa e quantidade de queijo mudam gorduras e calorias.',
      'Estimativa de receita composta','2 fatias de pão de forma + presunto + muçarela + pouca gordura na chapa.',
      {energyKcal:245,proteinG:11.5,carbsG:23,fatG:11.5},{energyKcal:285,proteinG:13.5,carbsG:26,fatG:14},{energyKcal:335,proteinG:15.5,carbsG:29,fatG:18},
      [p('one','1 lanche (aprox. 110 g)',110,1.1),p('100g','100 g (pesar de preferência)',100,1)]),
    estFood('salgadinho-milho','Salgadinho de milho / chips de pacote (estimativa)','Porções e petiscos',
      ['salgadinho','salgadinho de pacote','chips','doritos','cheetos','fandangos','besteira','snack'],
      'other','Estimativa para salgadinhos de milho extrusados ou fritos de pacote.',
      'Varia conforme sabor e marca; confira o rótulo da embalagem quando disponível.',
      'Estimativa de referência','Média de rótulos comerciais de salgadinhos de milho no Brasil.',
      {energyKcal:440,proteinG:5,carbsG:55,fatG:20},{energyKcal:500,proteinG:6.5,carbsG:60,fatG:25.5},{energyKcal:560,proteinG:8,carbsG:66,fatG:32},
      [p('small','1 porção de rótulo (aprox. 25 g)',25,0.25),p('medium','1 pacote pequeno (aprox. 55 g)',55,0.55),p('100g','100 g',100,1)]),
    estFood('pipoca-manteiga','Pipoca com manteiga / micro-ondas (estimativa)','Porções e petiscos',
      ['pipoca','pipoca manteiga','pipoca de microondas','pipoca cinema','besteira'],
      'cooked','Estimativa para pipoca estourada com óleo/manteiga e sal (ou micro-ondas sabor manteiga).',
      'Pipoca sem óleo tem bem menos calorias; manteiga de cinema eleva bastante a gordura.',
      'Estimativa de referência','Média de pipocas com manteiga comerciais e de panela.',
      {energyKcal:390,proteinG:7.5,carbsG:50,fatG:16},{energyKcal:470,proteinG:9,carbsG:57,fatG:23},{energyKcal:550,proteinG:10,carbsG:63,fatG:30},
      [p('small','1 porção pequena (aprox. 30 g)',30,0.3),p('medium','1 pacote médio (aprox. 60 g)',60,0.6),p('100g','100 g',100,1)]),
    estFood('chocolate-ao-leite','Chocolate ao leite em barra (estimativa)','Doces e bolos',
      ['chocolate','chocolate ao leite','barra de chocolate','bombom','besteira','doce'],
      'other','Estimativa para chocolate ao leite tradicional em barra. Versões com recheio, amendoim ou biscoito podem variar.',
      'Média de rótulos comerciais de chocolate ao leite no Brasil (~530–550 kcal/100 g).',
      'Estimativa de referência','Média de rótulos de chocolate ao leite comercial.',
      {energyKcal:505,proteinG:5.5,carbsG:54,fatG:28},{energyKcal:535,proteinG:7,carbsG:58,fatG:31},{energyKcal:570,proteinG:8.5,carbsG:62,fatG:35},
      [p('square','1 fileira / porção (aprox. 25 g)',25,0.25),p('bar','1 barra pequena (aprox. 80 g)',80,0.8),p('100g','100 g',100,1)]),
    estFood('biscoito-recheado','Biscoito recheado de chocolate (estimativa)','Doces e bolos',
      ['biscoito recheado','bolacha recheada','oreo','negresco','passatempo','besteira','doce'],
      'other','Estimativa para biscoitos doces recheados de chocolate ou baunilha.',
      'Varia entre marcas; confira o rótulo do pacote quando possível.',
      'Estimativa de referência','Média de rótulos comerciais de biscoitos recheados no Brasil.',
      {energyKcal:445,proteinG:5,carbsG:64,fatG:18},{energyKcal:480,proteinG:6,carbsG:69,fatG:20.5},{energyKcal:520,proteinG:7.5,carbsG:74,fatG:24},
      [p('three','3 biscoitos (aprox. 30 g)',30,0.3),p('five','5 biscoitos (aprox. 50 g)',50,0.5),p('100g','100 g',100,1)]),
    estFood('sorvete-massa','Sorvete de massa cremoso (estimativa)','Sobremesas',
      ['sorvete','sorvete de massa','sorvete chocolate','sorvete creme','gelato','besteira','sobremesa'],
      'other','Estimativa para sorvete cremoso de massa (chocolate, creme, flocos, morango). Coberturas e casquinha devem ser lançadas à parte.',
      'Picolés de fruta ou sorbets têm calorias bem menores.',
      'Estimativa de referência','Média de rótulos comerciais de sorvetes de massa cremosos.',
      {energyKcal:170,proteinG:2.5,carbsG:22,fatG:7.5},{energyKcal:205,proteinG:3.5,carbsG:26,fatG:9.8},{energyKcal:255,proteinG:4.5,carbsG:30,fatG:13},
      [p('scoop','1 bola média (aprox. 60 g)',60,0.6),p('two','2 bolas médias (aprox. 120 g)',120,1.2),p('100g','100 g',100,1)]),
    estFood('milkshake-chocolate','Milkshake de chocolate (estimativa)','Sobremesas',
      ['milkshake','milk shake','milk-shake','milkshake chocolate','besteira','bebida doce'],
      'other','Estimativa para milkshake tradicional de sorvete, leite integral e calda de chocolate. Adicional de chantilly altera calorias.',
      'Densidade aproximada ~1 g/ml para facilitar lançamento rápido.',
      'Estimativa de receita','Média de milkshakes de lanchonetes e redes de fast food.',
      {energyKcal:125,proteinG:3,carbsG:19,fatG:4},{energyKcal:155,proteinG:3.8,carbsG:23,fatG:5.5},{energyKcal:195,proteinG:4.5,carbsG:28,fatG:7.5},
      [p('small','1 copo pequeno (aprox. 300 g)',300,3),p('large','1 copo grande (aprox. 500 g)',500,5),p('100g','100 g (aprox. 100 ml)',100,1)]),
    estFood('refrigerante-cola','Refrigerante tradicional sabor cola (estimativa)','Bebidas e leite',
      ['refrigerante','refri','coca','coca cola','coca-cola','pepsi','guarana','besteira'],
      'other','Estimativa para refrigerante regular com açúcar (densidade aproximada 1 g/ml). Para versão zero açúcar, use o item de refrigerante zero.',
      'Aproximadamente 10,5 g de açúcar por 100 ml.',
      'Estimativa de referência','Média de rótulos comerciais de refrigerante cola tradicional no Brasil.',
      {energyKcal:40,proteinG:0,carbsG:10,fatG:0},{energyKcal:42,proteinG:0,carbsG:10.6,fatG:0},{energyKcal:46,proteinG:0,carbsG:11.5,fatG:0},
      [p('cup','1 copo (aprox. 200 ml / 200 g)',200,2),p('can','1 lata (aprox. 350 ml / 350 g)',350,3.5),p('100g','100 ml (aprox. 100 g)',100,1)]),
    estFood('refrigerante-zero','Refrigerante zero açúcar (estimativa)','Bebidas e leite',
      ['refrigerante zero','refri zero','coca zero','coca-cola zero','pepsi black','guarana zero','zero acucar'],
      'other','Estimativa para refrigerantes zero açúcar (cola, guaraná, limão). Densidade aproximada 1 g/ml.',
      'Praticamente isento de calorias e macronutrientes; confira o rótulo do sabor.',
      'Estimativa de referência','Média de rótulos comerciais de refrigerantes zero açúcar no Brasil.',
      {energyKcal:0,proteinG:0,carbsG:0,fatG:0},{energyKcal:0,proteinG:0,carbsG:0,fatG:0},{energyKcal:2,proteinG:0,carbsG:0.4,fatG:0},
      [p('cup','1 copo (aprox. 200 ml / 200 g)',200,2),p('can','1 lata (aprox. 350 ml / 350 g)',350,3.5),p('100g','100 ml (aprox. 100 g)',100,1)]),
    estFood('pastel-vento','Pastel de vento frito (sem recheio — estimativa)','Salgados e lanches',
      ['pastel de vento','pastel sem recheio','pastel feira','besteira','salgado frito'],
      'cooked','Estimativa para massa de pastel frita sem recheio.',
      'Absorção de óleo na fritura altera bastante o resultado.',
      'Estimativa de referência','Média de massa de pastel frita comercial.',
      {energyKcal:330,proteinG:6,carbsG:45,fatG:14},{energyKcal:390,proteinG:7.2,carbsG:51,fatG:17.5},{energyKcal:450,proteinG:8.5,carbsG:57,fatG:22},
      [p('one','1 unidade média (aprox. 70 g)',70,0.7),p('100g','100 g preparados',100,1)]),
    estFood('caldo-de-cana','Caldo de cana / garapa (estimativa)','Bebidas e leite',
      ['caldo de cana','garapa','cana de acucar','feira','besteira'],
      'raw','Estimativa para caldo de cana puro extraído na hora (densidade aproximada 1 g/ml).',
      'Rico em açúcares naturais (sacarose); acréscimo de limão ou abacaxi pouco altera calorias.',
      'Estimativa de referência','Faixa típica de caldo de cana fresco no Brasil.',
      {energyKcal:55,proteinG:0,carbsG:13.5,fatG:0},{energyKcal:65,proteinG:0.2,carbsG:16,fatG:0},{energyKcal:78,proteinG:0.4,carbsG:19,fatG:0.1},
      [p('cup','1 copo pequeno (aprox. 200 ml / 200 g)',200,2),p('large','1 copo grande (aprox. 400 ml / 400 g)',400,4),p('100g','100 ml (aprox. 100 g)',100,1)]),
    estFood('kibe-frito','Kibe (quibe) frito (estimativa)','Salgados e lanches',
      ['kibe','quibe','kibe frito','quibe frito','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para kibe frito de trigo para kibe e carne bovina.',
      'Tamanho e absorção de óleo na fritura variam muito.',
      'Estimativa de referência','Média de kibes fritos comerciais e de festa.',
      {energyKcal:240,proteinG:10,carbsG:22,fatG:12},{energyKcal:290,proteinG:12.5,carbsG:26,fatG:15},{energyKcal:350,proteinG:15,carbsG:31,fatG:19},
      [p('mini','1 mini de festa (aprox. 25 g)',25,0.25),p('one','1 unidade média (aprox. 80 g)',80,0.8),p('100g','100 g preparados',100,1)]),
    estFood('bolinha-queijo-frita','Bolinha de queijo frita (estimativa)','Salgados e lanches',
      ['bolinha de queijo','bolinha queijo','salgado de queijo','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para bolinha de queijo empanada e frita em óleo.',
      'Recheio de muçarela e empanamento variam bastante entre receitas.',
      'Estimativa de referência','Média de salgadinhos de queijo fritos no Brasil.',
      {energyKcal:275,proteinG:9,carbsG:27,fatG:14},{energyKcal:330,proteinG:11,carbsG:32,fatG:17.5},{energyKcal:390,proteinG:13,carbsG:37,fatG:22},
      [p('mini','1 mini de festa (aprox. 20 g)',20,0.2),p('five','5 minis (aprox. 100 g)',100,1),p('100g','100 g preparados',100,1)]),
    estFood('risoles-presunto-queijo','Risoles de presunto e queijo frito (estimativa)','Salgados e lanches',
      ['risoles','risole','risoles de presunto e queijo','risole queijo','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para risoles empanado e frito recheado com presunto e queijo.',
      'Recheio cremoso e absorção de óleo na fritura alteram as calorias.',
      'Estimativa de referência','Média de risoles fritos comerciais.',
      {energyKcal:250,proteinG:8.5,carbsG:28,fatG:11},{energyKcal:300,proteinG:10.5,carbsG:33,fatG:14},{energyKcal:360,proteinG:12.5,carbsG:38,fatG:18},
      [p('mini','1 mini de festa (aprox. 25 g)',25,0.25),p('one','1 unidade média (aprox. 90 g)',90,0.9),p('100g','100 g preparados',100,1)]),
    estFood('risoles-carne','Risoles de carne frito (estimativa)','Salgados e lanches',
      ['risoles de carne','risole de carne','risoles carne','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para risoles empanado e frito recheado com carne moída.',
      'Massa e quantidade de óleo na fritura deslocam os extremos.',
      'Estimativa de referência','Média de risoles de carne fritos comerciais.',
      {energyKcal:240,proteinG:9,carbsG:27,fatG:10.5},{energyKcal:290,proteinG:11,carbsG:32,fatG:13},{energyKcal:345,proteinG:13,carbsG:37,fatG:17},
      [p('mini','1 mini de festa (aprox. 25 g)',25,0.25),p('one','1 unidade média (aprox. 90 g)',90,0.9),p('100g','100 g preparados',100,1)]),
    estFood('bolinho-bacalhau-frito','Bolinho de bacalhau frito (estimativa)','Salgados e lanches',
      ['bolinho de bacalhau','bolinho bacalhau','salgado frito','petisco','natal'],
      'cooked','Estimativa para bolinho de bacalhau com batata, frito em imersão.',
      'Proporção de bacalhau vs. batata e absorção de óleo variam muito.',
      'Estimativa de referência','Média de bolinhos de bacalhau fritos de bar/restaurante.',
      {energyKcal:215,proteinG:10,carbsG:19,fatG:11},{energyKcal:265,proteinG:12.5,carbsG:23,fatG:14},{energyKcal:320,proteinG:15,carbsG:27,fatG:18},
      [p('one','1 unidade média (aprox. 35 g)',35,0.35),p('four','4 unidades (aprox. 140 g)',140,1.4),p('100g','100 g preparados',100,1)]),
    estFood('enroladinho-salsicha-frito','Enroladinho de salsicha frito (estimativa)','Salgados e lanches',
      ['enroladinho de salsicha','enroladinho salsicha','salsicha empanada','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para enroladinho de salsicha em massa empanada e frita.',
      'Salsicha e massa frita elevam calorias e gorduras saturadas.',
      'Estimativa de referência','Média de enroladinhos de salsicha fritos comerciais.',
      {energyKcal:265,proteinG:8,carbsG:26,fatG:14},{energyKcal:315,proteinG:9.5,carbsG:30,fatG:17.5},{energyKcal:375,proteinG:11,carbsG:35,fatG:22},
      [p('mini','1 mini de festa (aprox. 25 g)',25,0.25),p('one','1 unidade média (aprox. 80 g)',80,0.8),p('100g','100 g preparados',100,1)]),
    estFood('croquete-carne-frito','Croquete de carne frito (estimativa)','Salgados e lanches',
      ['croquete','croquete de carne','croquete frito','salgado frito','salgadinho de festa','besteira'],
      'cooked','Estimativa para croquete de carne empanado e frito em óleo.',
      'Varia conforme a proporção de carne, farinha e óleo absorvido.',
      'Estimativa de referência','Média de croquetes de carne fritos comerciais.',
      {energyKcal:245,proteinG:9.5,carbsG:24,fatG:12},{energyKcal:295,proteinG:11.5,carbsG:28,fatG:15},{energyKcal:350,proteinG:13.5,carbsG:33,fatG:19},
      [p('mini','1 mini de festa (aprox. 25 g)',25,0.25),p('one','1 unidade média (aprox. 70 g)',70,0.7),p('100g','100 g preparados',100,1)]),
    estFood('bolinho-carne-frito','Bolinho de carne frito (estimativa)','Salgados e lanches',
      ['bolinho de carne','bolinho carne','salgado frito','petisco','besteira'],
      'cooked','Estimativa para bolinho de carne moída temperada frito.',
      'Gordura da carne e óleo da fritura definem a faixa.',
      'Estimativa de referência','Média de bolinhos de carne fritos caseiros e de boteco.',
      {energyKcal:225,proteinG:13,carbsG:12,fatG:14},{energyKcal:275,proteinG:16,carbsG:15,fatG:17},{energyKcal:330,proteinG:19,carbsG:18,fatG:21},
      [p('one','1 unidade média (aprox. 40 g)',40,0.4),p('three','3 unidades (aprox. 120 g)',120,1.2),p('100g','100 g preparados',100,1)]),
    estFood('pastel-frango-frito','Pastel de frango frito (estimativa)','Salgados e lanches',
      ['pastel de frango','pastel frango','pastel frito','salgado frito','besteira'],
      'cooked','Estimativa para pastel de feira recheado com frango desfiado, frito em óleo.',
      'Catupiry ou requeijão no recheio desloca para a faixa alta.',
      'Estimativa de referência','Média de pastéis de frango fritos comerciais.',
      {energyKcal:280,proteinG:10,carbsG:33,fatG:12},{energyKcal:335,proteinG:12.5,carbsG:38,fatG:15},{energyKcal:395,proteinG:15,carbsG:43,fatG:19},
      [p('one','1 unidade média (aprox. 100 g)',100,1),p('large','1 pastel grande de feira (aprox. 150 g)',150,1.5),p('100g','100 g preparados',100,1)]),
    estFood('pastel-pizza-frito','Pastel de pizza frito (estimativa)','Salgados e lanches',
      ['pastel de pizza','pastel pizza','pastel frito','salgado frito','besteira'],
      'cooked','Estimativa para pastel frito recheado com muçarela, presunto, tomate e orégano.',
      'Tamanho e absorção de óleo variam muito entre feiras.',
      'Estimativa de referência','Média de pastéis de pizza fritos comerciais.',
      {energyKcal:295,proteinG:9,carbsG:33,fatG:14},{energyKcal:350,proteinG:11,carbsG:38,fatG:17},{energyKcal:410,proteinG:13.5,carbsG:43,fatG:21},
      [p('one','1 unidade média (aprox. 100 g)',100,1),p('large','1 pastel grande de feira (aprox. 150 g)',150,1.5),p('100g','100 g preparados',100,1)]),
  ];

  // Carnes, preparos de carnes, peixes e opções proteicas natalinas que ainda não constavam no catálogo.
  const extraMeatFoods=[
    estFood('alcatra-grelhada','Alcatra bovina grelhada (estimativa)','Carnes bovinas',
      ['alcatra','bife de alcatra','alcatra grelhada','carne bovina'],
      'cooked','Estimativa para alcatra bovina sem capa de gordura, grelhada.',
      'Corte magro a moderado; capa de gordura externa eleva calorias e lipídios.',
      'Estimativa de referência','Faixa típica de alcatra grelhada na literatura brasileira de composição.',
      {energyKcal:185,proteinG:28,carbsG:0,fatG:7},{energyKcal:215,proteinG:31,carbsG:0,fatG:9.5},{energyKcal:255,proteinG:33,carbsG:0,fatG:13.5},
      [p('small','1 bife pequeno (aprox. 80 g)',80,0.8),p('medium','1 bife médio (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('file-mignon-grelhado','Filé mignon bovino grelhado (estimativa)','Carnes bovinas',
      ['file mignon','filé mignon','mignon grelhado','carne bovina magra'],
      'cooked','Estimativa para filé mignon bovino limpo, grelhado sem molhos.',
      'Molhos de queijo ou madeira devem ser lançados à parte.',
      'Estimativa de referência','Faixa típica de filé mignon grelhado.',
      {energyKcal:180,proteinG:29,carbsG:0,fatG:6.5},{energyKcal:210,proteinG:32,carbsG:0,fatG:8.8},{energyKcal:245,proteinG:34,carbsG:0,fatG:12},
      [p('small','1 medalhão pequeno (aprox. 80 g)',80,0.8),p('medium','1 bife médio (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('fraldinha-grelhada','Fraldinha bovina grelhada (estimativa)','Carnes bovinas',
      ['fraldinha','churrasco fraldinha','carne bovina'],
      'cooked','Estimativa para fraldinha grelhada / churrasco.',
      'Teor de gordura varia conforme limpeza do corte.',
      'Estimativa de referência','Faixa típica de fraldinha grelhada.',
      {energyKcal:215,proteinG:26,carbsG:0,fatG:11},{energyKcal:255,proteinG:29,carbsG:0,fatG:15},{energyKcal:305,proteinG:31,carbsG:0,fatG:20},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('costela-bovina-assada','Costela bovina assada (estimativa)','Carnes bovinas',
      ['costela','costela bovina','costela assada','churrasco costela'],
      'cooked','Estimativa para parte comestível da costela bovina assada (sem osso).',
      'Corte rico em gordura entremeada; limpeza altera bastante as calorias.',
      'Estimativa de referência','Faixa típica de costela bovina assada.',
      {energyKcal:285,proteinG:22,carbsG:0,fatG:21},{energyKcal:340,proteinG:25,carbsG:0,fatG:26},{energyKcal:400,proteinG:27,carbsG:0,fatG:32},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g sem osso',100,1)]),
    estFood('carne-moida-refogada','Carne moída bovina refogada (estimativa)','Carnes bovinas',
      ['carne moida','carne moída','carne moida refogada','patinho moido','acem moido'],
      'cooked','Estimativa para carne moída refogada com pouco óleo e temperos básicos.',
      'Patinho fica próximo à faixa baixa; acém/músculo fica na faixa média/alta.',
      'Estimativa de referência','Faixa típica para carne moída refogada brasileira.',
      {energyKcal:180,proteinG:24,carbsG:0.5,fatG:8},{energyKcal:225,proteinG:27,carbsG:1,fatG:12},{energyKcal:275,proteinG:29,carbsG:2,fatG:17},
      [p('spoon','2 colheres de sopa (aprox. 60 g)',60,0.6),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('carne-de-panela','Carne de panela cozida (acém/músculo — estimativa)','Carnes bovinas',
      ['carne de panela','carne cozida','acem','músculo','musculo cozido'],
      'cooked','Estimativa para carne bovina cozida na pressão com temperos e pouco molho.',
      'Varia conforme o corte e a gordura do refogado.',
      'Estimativa de referência','Faixa típica de carne de panela caseira.',
      {energyKcal:175,proteinG:25,carbsG:0.5,fatG:7},{energyKcal:215,proteinG:28,carbsG:1.5,fatG:10.5},{energyKcal:260,proteinG:31,carbsG:3,fatG:14.5},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('bife-parmegiana','Bife bovino à parmegiana (estimativa)','Carnes bovinas',
      ['bife parmegiana','parmegiana','parmegiana de carne','bife a parmegiana'],
      'cooked','Estimativa para bife empanado, frito e coberto com molho de tomate e queijo muçarela.',
      'Quantidade de queijo, óleo da fritura e molho alteram bastante o resultado.',
      'Estimativa de receita composta','Bife à milanesa + molho de tomate + muçarela gratinada.',
      {energyKcal:265,proteinG:18,carbsG:10,fatG:17},{energyKcal:315,proteinG:21,carbsG:13,fatG:20},{energyKcal:375,proteinG:24,carbsG:16,fatG:25},
      [p('small','1 bife pequeno (aprox. 140 g)',140,1.4),p('medium','1 bife médio (aprox. 200 g)',200,2),p('100g','100 g prontos',100,1)]),
    estFood('carne-seca-cozida','Carne-seca / charque cozida (estimativa)','Carnes bovinas',
      ['carne seca','carne-seca','charque','jaba','jabá','carne de sol'],
      'cooked','Estimativa para carne-seca dessalgada e cozida.',
      'Se refogada em manteiga de garrafa ou óleo, some a gordura à parte.',
      'Estimativa de referência','Faixa típica de carne-seca dessalgada cozida.',
      {energyKcal:235,proteinG:27,carbsG:0,fatG:13},{energyKcal:275,proteinG:30,carbsG:0,fatG:16.5},{energyKcal:320,proteinG:33,carbsG:0,fatG:21},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('figado-bovino-grelhado','Fígado bovino grelhado (estimativa)','Carnes bovinas',
      ['figado','fígado','figado bovino','bife de figado','acebolado'],
      'cooked','Estimativa para fígado bovino grelhado sem excesso de óleo.',
      'Cebola e óleo do preparo podem ser registrados à parte.',
      'Estimativa de referência','Faixa típica de fígado bovino grelhado.',
      {energyKcal:175,proteinG:25,carbsG:4,fatG:5.5},{energyKcal:205,proteinG:28,carbsG:5.5,fatG:7.5},{energyKcal:240,proteinG:31,carbsG:7,fatG:10},
      [p('small','1 bife pequeno (aprox. 80 g)',80,0.8),p('medium','1 bife médio (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('costelinha-suina-assada','Costelinha suína assada (estimativa)','Carnes suínas',
      ['costelinha','costelinha de porco','costelinha suina','costela suina','bbq'],
      'cooked','Estimativa para parte comestível da costelinha suína assada (sem molho barbecue doce).',
      'Se levar molho barbecue, adicione o molho separadamente.',
      'Estimativa de referência','Faixa típica de costelinha suína assada.',
      {energyKcal:260,proteinG:22,carbsG:0,fatG:18},{energyKcal:310,proteinG:25,carbsG:0,fatG:22.5},{energyKcal:365,proteinG:28,carbsG:1,fatG:28},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g sem osso',100,1)]),
    estFood('linguica-toscana-assada','Linguiça toscana assada / grelhada (estimativa)','Carnes suínas',
      ['linguica toscana','linguiça toscana','linguica churrasco','churrasco linguica'],
      'cooked','Estimativa para linguiça suína toscana grelhada ou assada (churrasco/Air Fryer).',
      'Teor de gordura varia entre marcas artesanais e industriais.',
      'Estimativa de referência','Faixa típica de linguiça toscana grelhada.',
      {energyKcal:265,proteinG:16,carbsG:1,fatG:21},{energyKcal:310,proteinG:19,carbsG:2,fatG:25},{energyKcal:360,proteinG:21,carbsG:3,fatG:30},
      [p('one','1 gomo médio (aprox. 75 g)',75,0.75),p('two','2 gomos médios (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('tender-natalino','Tender suíno assado (Natal — estimativa)','Carnes suínas',
      ['tender','tender natalino','tender bolinha','ceia natal','natal'],
      'cooked','Estimativa para tender (presunto defumado suíno) assado, sem glacê doce de mel/abacaxi.',
      'Glacês açucarados adicionam carboidratos à parte.',
      'Estimativa de referência','Média de rótulos comerciais de tender no Brasil.',
      {energyKcal:150,proteinG:18,carbsG:1,fatG:7.5},{energyKcal:180,proteinG:21,carbsG:2,fatG:9.5},{energyKcal:215,proteinG:24,carbsG:4,fatG:12},
      [p('slice','2 fatias médias (aprox. 70 g)',70,0.7),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('sobrecoxa-frango-sem-pele','Sobrecoxa de frango assada, sem pele (estimativa)','Frango e aves',
      ['sobrecoxa','sobrecoxa sem pele','sobrecoxa assada','frango assado'],
      'cooked','Estimativa para sobrecoxa de frango assada/Air Fryer, sem pele e sem osso.',
      'Mais suculenta e levemente mais calórica que o peito de frango.',
      'Estimativa de referência','Faixa típica de sobrecoxa sem pele assada.',
      {energyKcal:165,proteinG:25,carbsG:0,fatG:6.5},{energyKcal:190,proteinG:27.5,carbsG:0,fatG:8.5},{energyKcal:220,proteinG:29.5,carbsG:0,fatG:11},
      [p('one','1 unidade média s/ osso (aprox. 100 g)',100,1),p('large','1 unidade grande (aprox. 140 g)',140,1.4),p('100g','100 g sem osso',100,1)]),
    estFood('sobrecoxa-frango-com-pele','Sobrecoxa de frango assada, com pele (estimativa)','Frango e aves',
      ['sobrecoxa com pele','sobrecoxa assada com pele','frango assado com pele'],
      'cooked','Estimativa para sobrecoxa de frango assada com pele (parte comestível sem osso).',
      'A pele aumenta substancialmente as gorduras e calorias.',
      'Estimativa de referência','Faixa típica de sobrecoxa com pele assada.',
      {energyKcal:210,proteinG:22,carbsG:0,fatG:12.5},{energyKcal:240,proteinG:24.5,carbsG:0,fatG:15},{energyKcal:275,proteinG:27,carbsG:0,fatG:18.5},
      [p('one','1 unidade média s/ osso (aprox. 110 g)',110,1.1),p('100g','100 g sem osso',100,1)]),
    estFood('coracao-frango-grelhado','Coração de frango grelhado / churrasco (estimativa)','Frango e aves',
      ['coracao de frango','coração de frango','coracaozinho','churrasco coracao'],
      'cooked','Estimativa para coração de frango grelhado ou assado na churrasqueira.',
      'Rico em proteína, com teor moderado a alto de gordura.',
      'Estimativa de referência','Faixa típica de coração de frango preparado.',
      {energyKcal:180,proteinG:23,carbsG:0.5,fatG:9},{energyKcal:210,proteinG:26,carbsG:1,fatG:11},{energyKcal:245,proteinG:28,carbsG:1.5,fatG:14},
      [p('skewer','1 espetinho (aprox. 70 g)',70,0.7),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('frango-parmegiana','Filé de frango à parmegiana (estimativa)','Frango e aves',
      ['frango parmegiana','parmegiana de frango','file de frango a parmegiana'],
      'cooked','Estimativa para filé de frango empanado com molho de tomate e queijo muçarela.',
      'Fritura e quantidade de queijo alteram bastante as calorias.',
      'Estimativa de receita composta','Frango empanado + molho de tomate + muçarela.',
      {energyKcal:215,proteinG:19,carbsG:9,fatG:11},{energyKcal:260,proteinG:22,carbsG:12,fatG:14},{energyKcal:310,proteinG:25,carbsG:15,fatG:18},
      [p('small','1 filé pequeno (aprox. 140 g)',140,1.4),p('medium','1 filé médio (aprox. 200 g)',200,2),p('100g','100 g prontos',100,1)]),
    estFood('peru-assado-natal','Peru assado (Natal — estimativa)','Frango e aves',
      ['peru','peru assado','peru de natal','ave natalina','ceia natal','natal'],
      'cooked','Estimativa para carne de peru assado (média peito e coxa sem pele excessiva).',
      'Peito de peru sem pele tende à faixa baixa (~155 kcal); carne escura com pele tende à alta.',
      'Estimativa de referência','Faixa típica de peru assado.',
      {energyKcal:145,proteinG:26,carbsG:0,fatG:3.5},{energyKcal:175,proteinG:29,carbsG:0,fatG:6},{energyKcal:215,proteinG:31,carbsG:0.5,fatG:9.5},
      [p('slice','2 fatias médias (aprox. 100 g)',100,1),p('large','1 porção maior (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('chester-assado-natal','Chester / ave natalina assada (estimativa)','Frango e aves',
      ['chester','chester assado','fiesta','ave natalina','ceia natal','natal'],
      'cooked','Estimativa para chester/ave festiva temperada assada.',
      'Versão com pele e manteiga aproxima-se da faixa alta.',
      'Estimativa de referência','Faixa típica de aves festivas temperadas assadas.',
      {energyKcal:160,proteinG:24,carbsG:0,fatG:6},{energyKcal:190,proteinG:26.5,carbsG:0.5,fatG:8.5},{energyKcal:230,proteinG:29,carbsG:1,fatG:12},
      [p('slice','2 fatias médias (aprox. 100 g)',100,1),p('large','1 porção maior (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('salmao-grelhado','Salmão grelhado (estimativa)','Peixes',
      ['salmao','salmão','salmao grelhado','peixe grelhado'],
      'cooked','Estimativa para filé de salmão grelhado sem molhos.',
      'Rico em proteínas e gorduras boas (ômega-3).',
      'Estimativa de referência','Faixa típica de salmão cultivado grelhado.',
      {energyKcal:180,proteinG:22,carbsG:0,fatG:9.5},{energyKcal:210,proteinG:25,carbsG:0,fatG:12},{energyKcal:245,proteinG:27,carbsG:0,fatG:15},
      [p('small','1 posta pequena (aprox. 100 g)',100,1),p('medium','1 posta média (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('tilapia-grelhada','Filé de tilápia grelhado (estimativa)','Peixes',
      ['tilapia','tilápia','file de tilapia','peixe branco','peixe grelhado'],
      'cooked','Estimativa para filé de tilápia grelhado ou assado com pouco óleo.',
      'Peixe magro e muito rico em proteína.',
      'Estimativa de referência','Faixa típica de tilápia grelhada.',
      {energyKcal:110,proteinG:23,carbsG:0,fatG:1.5},{energyKcal:128,proteinG:26,carbsG:0,fatG:2.6},{energyKcal:150,proteinG:28,carbsG:0,fatG:4},
      [p('one','1 filé médio (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('bacalhau-assado','Bacalhau assado / cozido (Natal e Ano Novo — estimativa)','Peixes',
      ['bacalhau','bacalhau assado','bacalhau cozido','bacalhoada','ceia natal','ano novo','natal'],
      'cooked','Estimativa para posta de bacalhau dessalgado e assado/cozido, sem excesso de azeite ou batatas.',
      'Azeite, batatas e azeitonas da bacalhoada devem ser lançados à parte.',
      'Estimativa de referência','Faixa típica de bacalhau dessalgado pronto.',
      {energyKcal:135,proteinG:26,carbsG:0,fatG:2.5},{energyKcal:165,proteinG:29,carbsG:0.5,fatG:4.5},{energyKcal:210,proteinG:32,carbsG:1,fatG:8},
      [p('medium','1 posta média (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('atum-em-agua','Atum sólido em água, drenado (estimativa)','Peixes',
      ['atum','atum em lata','atum em agua','atum natural','proteina'],
      'other','Estimativa para atum enlatado em água, escorrido.',
      'Para atum em óleo, o valor calórico e de gorduras é maior.',
      'Estimativa de referência','Média de rótulos comerciais de atum em água drenado.',
      {energyKcal:100,proteinG:22,carbsG:0,fatG:0.8},{energyKcal:116,proteinG:25.5,carbsG:0,fatG:1.2},{energyKcal:135,proteinG:28,carbsG:0,fatG:2},
      [p('can','1 lata drenada (aprox. 120 g)',120,1.2),p('half','½ lata (aprox. 60 g)',60,0.6),p('100g','100 g drenados',100,1)]),
    estFood('camarao-grelhado','Camarão cozido / grelhado (estimativa)','Peixes',
      ['camarao','camarão','camarao grelhado','camarao cozido','frutos do mar'],
      'cooked','Estimativa para camarão sem casca, cozido ou grelhado com mínimo de óleo.',
      'Molhos, creme de leite ou empanamento alteram bastante os valores.',
      'Estimativa de referência','Faixa típica de camarão cozido/grelhado.',
      {energyKcal:85,proteinG:18,carbsG:0.5,fatG:0.8},{energyKcal:105,proteinG:21,carbsG:1,fatG:1.5},{energyKcal:130,proteinG:24,carbsG:1.5,fatG:2.8},
      [p('medium','1 porção média (aprox. 100 g)',100,1),p('large','1 porção grande (aprox. 150 g)',150,1.5),p('100g','100 g prontos',100,1)]),
    estFood('ovo-mexido','Ovo mexido (com pouco óleo/manteiga — estimativa)','Ovos',
      ['ovo mexido','ovos mexidos','cafe da manha','proteina'],
      'cooked','Estimativa para ovos mexidos feitos com pequena quantidade de manteiga ou óleo.',
      'Adição de queijo, requeijão ou bastante manteiga eleva gorduras e calorias.',
      'Estimativa de referência','Ovos inteiros mexidos com pouca gordura adicionada.',
      {energyKcal:165,proteinG:11,carbsG:1,fatG:12},{energyKcal:195,proteinG:12.5,carbsG:1.5,fatG:15},{energyKcal:235,proteinG:13.5,carbsG:2,fatG:19},
      [p('one','1 ovo mexido (aprox. 50 g)',50,0.5),p('two','2 ovos mexidos (aprox. 100 g)',100,1),p('100g','100 g prontos',100,1)]),
    estFood('maminha-assada','Maminha bovina assada / grelhada (estimativa)','Carnes bovinas',
      ['maminha','maminha assada','maminha grelhada','churrasco maminha','carne bovina'],
      'cooked','Estimativa para maminha bovina assada ou grelhada sem excesso de gordura externa.',
      'Capa de gordura externa eleva calorias e lipídios.',
      'Estimativa de referência','Faixa típica de maminha assada/grelhada.',
      {energyKcal:195,proteinG:26,carbsG:0,fatG:9.5},{energyKcal:230,proteinG:29,carbsG:0,fatG:12.5},{energyKcal:275,proteinG:31,carbsG:0,fatG:17},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('cupim-assado','Cupim bovino assado (estimativa)','Carnes bovinas',
      ['cupim','cupim assado','churrasco cupim','carne bovina'],
      'cooked','Estimativa para cupim bovino assado lentamente.',
      'Corte tradicionalmente rico em gordura entremeada.',
      'Estimativa de referência','Faixa típica de cupim bovino assado.',
      {energyKcal:260,proteinG:22,carbsG:0,fatG:19},{energyKcal:315,proteinG:25,carbsG:0,fatG:24},{energyKcal:375,proteinG:27,carbsG:0,fatG:30},
      [p('small','1 porção pequena (aprox. 80 g)',80,0.8),p('medium','1 porção média (aprox. 120 g)',120,1.2),p('100g','100 g prontos',100,1)]),
    estFood('tulipinha-frango-assada','Coxinha da asa / tulipinha de frango assada (estimativa)','Frango e aves',
      ['tulipinha','coxinha da asa','coxinha de asa','asa de frango','meio da asa','churrasco frango'],
      'cooked','Estimativa para parte comestível de coxinha da asa/tulipinha assada ou na Air Fryer (com pele).',
      'Se frita em óleo ou empanada, as calorias sobem consideravelmente.',
      'Estimativa de referência','Faixa típica de asa/tulipinha de frango assada com pele.',
      {energyKcal:205,proteinG:21,carbsG:0,fatG:13},{energyKcal:245,proteinG:24,carbsG:0,fatG:16},{energyKcal:295,proteinG:26,carbsG:0.5,fatG:21},
      [p('two','2 unidades (aprox. 70 g sem osso)',70,0.7),p('four','4 unidades (aprox. 140 g sem osso)',140,1.4),p('100g','100 g sem osso',100,1)]),
    estFood('sardinha-em-oleo','Sardinha em lata ao óleo, drenada (estimativa)','Peixes',
      ['sardinha','sardinha em lata','sardinha em oleo','sardinha drenada','peixe'],
      'other','Estimativa para sardinha enlatada em óleo comestível, escorrida.',
      'A quantidade de óleo residual altera as gorduras totais.',
      'Estimativa de referência','Média de rótulos comerciais de sardinha em óleo drenada.',
      {energyKcal:180,proteinG:20,carbsG:0,fatG:10.5},{energyKcal:210,proteinG:23,carbsG:0,fatG:12.5},{energyKcal:250,proteinG:25,carbsG:0,fatG:16},
      [p('can','1 lata drenada (aprox. 85 g)',85,0.85),p('100g','100 g drenados',100,1)]),
  ];

  // User-supplied nutritional labels, 22/11/2026. Branding is not legible
  // in the photos, so the entries are explicitly unbranded. Per-100 g values
  // are from the label. The printed serving values can differ slightly from
  // grams × 100 g due to legally permitted tabular rounding. Never infer
  // unpictured fat/fiber values for the bread.
  const photographedPackagedFoods=[
    {
      id:'photo:hamburguer-frango-56g',
      name:'Hambúrguer de frango (congelado) — rótulo 56 g',
      category:'Frango e aves',
      aliases:['hamburguer de frango','hambúrguer de frango','hamburger frango',
        'carne de hamburguer de frango','bife de hamburguer frango','hamburguer frango',
        'hambúrguer frango','carne hamburguer de frango','frango para sanduiche'],
      preparation:'other',
      note:'Rótulo fotografado: 1 unidade de 56 g = 85 kcal, 7,6 g de proteína, 1,8 g de carboidratos e 5,3 g de gorduras. Por 100 g: 154 kcal, 14 g de proteína, 3,2 g de carboidratos, 9,5 g de gorduras, 0 g de fibras; 4,2 g de gorduras saturadas e 564 mg de sódio. Produto congelado, marca não identificada. Fritura, óleo e molhos adicionados devem ser lançados separadamente.',
      nutrientsPer100g:{energyKcal:154,proteinG:14,carbsG:3.2,fatG:9.5,fiberG:0},
      nutrientsPerServing:{energyKcal:85,proteinG:7.6,carbsG:1.8,fatG:5.3,fiberG:0},
      servingPortionId:'one',
      source:{name:'Fotografia do rótulo enviada pelo usuário',
        reference:'Hambúrguer de frango congelado; porção de 56 g (1 unidade), imagem 22/11/2026',
        license:'Transcrição do rótulo pessoal, fabricante não confirmado'},
      portions:[p('one','1 unidade (56 g)',56),p('half','½ unidade (28 g)',28),p('100g','100 g',100)],
    },
    {
      id:'photo:pao-forma-tradicional-50g',
      name:'Pão de forma tradicional — rótulo 50 g (2 fatias)',
      category:'Pães',
      aliases:['pão de forma','pao de forma','pao de forma tradicional','pão de sanduíche',
        'pao sanduiche','pão fatiado tradicional','pao fatiado','2 fatias','pão de hambúrguer fatiado'],
      preparation:'other',
      note:'Rótulo fotografado: 2 fatias (50 g) = 138 kcal, 25 g de carboidratos, 4,5 g de proteínas, 5,5 g de açúcares totais e 2,3 g de açúcares adicionados. Por 100 g: 275 kcal, 50 g de carboidratos, 9 g de proteínas, 11 g de açúcares totais e 4,5 g de açúcares adicionados. Gorduras e fibras NÃO puderam ser lidas na foto; não equivalem a zero. Marca não identificada. A porção é do pão sem recheios.',
      nutrientsPer100g:{energyKcal:275,proteinG:9,carbsG:50,fatG:null,fiberG:null},
      nutrientsPerServing:{energyKcal:138,proteinG:4.5,carbsG:25,fatG:null,fiberG:null},
      servingPortionId:'two',
      source:{name:'Fotografia do rótulo enviada pelo usuário',
        reference:'Pão de forma tradicional; porção de 50 g (2 fatias), imagem 22/11/2026',
        license:'Transcrição do rótulo pessoal, fabricante não confirmado'},
      portions:[p('two','2 fatias (50 g)',50),p('slice','1 fatia (25 g)',25),p('100g','100 g',100)],
    }
  ];

  // User-provided photo, 16/11/2026. The photo cannot measure mass or the
  // amount of filling. This is a recipe estimate, never a verified food label.
  // References:
  // https://www.receiteria.com.br/receita/joelho-salgado-de-frango/
  // https://admin.minikalzone.com.br/uploads/product/6/62cf24ca519858.34135385.pdf
  const photographedSnackFoods=[{
    // Foto de um hamburgão assado enviada em 24/11/2026.
    // Pão com gergelim e recheio visíveis, mas peso, queijo, molhos e
    // ingredientes não são confirmados. TBCA BRC0863A (cheeseburger)
    // dá referência de 267 kcal/100 g; esta entrada é uma faixa independente
    // e NÃO copia o resultado da TBCA como se fosse receita identificada.
    id:'recipe:hamburgao-assado-carne-presunto-2026',
    name:'Hamburgão assado (carne, presunto e queijo — estimativa)',
    category:'Salgados e lanches',
    aliases:['hamburgao','hamburgão','hamburgão assado','hamburgao assado',
      'hamburgão de carne','hamburgao de carne','pão de hambúrguer recheado',
      'salgado assado de hamburguer','salgado de hambúrguer','pao recheado carne presunto queijo',
      'hamburgão com gergelim','hamburgão recheado','lanche assado carne presunto'],
    preparation:'cooked',
    note:'Estimativa pela foto: pão dourado com gergelim e recheio que parece incluir hambúrguer de carne, presunto e possivelmente queijo. Receita e ingredientes NÃO confirmados; não há peso nem rótulo. Uma unidade de 220 g é hipótese ilustrativa, não pesagem. Use Peso exato em gramas quando possível; molhos, maionese e queijo extra podem mudar o resultado.',
    nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
    estimateGramsBase:100,
    estimate:{
      confidence:'low',servingLabel:'100 g de hamburgão assado com recheio provável',
      assumptions:'Referência de cheeseburger bovino com muçarela da TBCA BRC0863A (267 kcal/100 g, 13,5 g proteína, 29,2 g carboidratos, 10,9 g gorduras). Massa assada, presunto e possível queijo, proporções, óleo e peso são desconhecidos. Faixas são hipóteses de receita, não medição.',
      low:{energyKcal:230,proteinG:10,carbsG:25,fatG:10},
      central:{energyKcal:270,proteinG:14,carbsG:29,fatG:11},
      high:{energyKcal:340,proteinG:18,carbsG:32,fatG:16}
    },
    source:{
      name:'Estimativa visual e referência TBCA — USP/FoRC',
      reference:'Foto enviada em 24/11/2026; comparação TBCA BRC0863A (cheeseburger bovino com muçarela), sem receita confirmada.',
      license:'Estimativa independente; não equivale a rótulo nem pesagem'
    },
    portions:[
      p('one','1 unidade estimada (aprox. 220 g)',220,2.2),
      p('half','½ unidade estimada (aprox. 110 g)',110,1.1),
      p('small','1 unidade menor estimada (aprox. 180 g)',180,1.8),
      p('large','1 unidade maior estimada (aprox. 280 g)',280,2.8),
      p('100g','100 g (pesar de preferência)',100,1)
    ]
  },{
    id:'recipe:joelho-frango-assado-2026',
    name:'Joelho de frango assado (estimativa)',
    category:'Salgados e lanches',
    aliases:['joelho de frango','joelho frango','italiano de frango',
      'salgado assado de frango','pão recheado com frango','frango com requeijão',
      'enroladinho assado de frango','salgado joelho'],
    preparation:'cooked',
    note:'Estimado pela foto: massa assada com gergelim, frango e possível creme ou requeijão. O recheio exato e o peso NÃO foram medidos. Uma unidade sugerida tem aprox. 180 g; pese a porção quando possível. Valores de receita aproximados, não rótulo nem medição.',
    nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
    estimateGramsBase:100,
    estimate:{
      confidence:'low',servingLabel:'100 g de joelho de frango assado',
      assumptions:'Foto de salgado assado com frango e creme branco; massa, queijo/requeijão e óleo podem variar. Estimativa independente comparada a receita de joelho de frango (Receiteria) e salgado de frango de 220 g (Mini Kalzone). Peso de 180 g por unidade é hipótese visual, não aferição. Não confundir com dado de rótulo.',
      low:{energyKcal:260,proteinG:14,carbsG:28,fatG:6},
      central:{energyKcal:300,proteinG:17,carbsG:33,fatG:11},
      high:{energyKcal:350,proteinG:24,carbsG:41,fatG:17}
    },
    source:{
      name:'Estimativa pela foto e referências de receitas',
      reference:'Receiteria joelho de frango; Mini Kalzone tabela nutricional. Foto e peso apenas estimados, sem identificação de fabricante.',
      license:'Estimativa independente; não equivale a rótulo'
    },
    portions:[
      p('one','1 unidade estimada (aprox. 180 g)',180,1.8),
      p('small','1 unidade menor estimada (aprox. 140 g)',140,1.4),
      p('large','1 unidade maior estimada (aprox. 220 g)',220,2.2),
      p('100g','100 g (pesar de preferência)',100,1)
    ]
  }];

  const foods = [
    {
      id:'local:doce-cascao-acai-trufado-branco-500ml',
      name:'Doce Cascão — Açaí trufado Branco 500 ml',category:'Sobremesas',
      aliases:['açaí','acai','trufado','branco','ninho','doce cascao','doce cascão','sorveteria'],preparation:'other',
      note:'Estimativa não oficial. Açaí com creme Ninho em camadas e raspas de chocolate branco. O copo tem 500 ml; peso e receita não foram informados.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      source:{name:'Estimativa nutricional independente',reference:'Vitafrut, Nestlé Professional e referência de chocolate branco; ver docs/acai-estimates.md',license:'Estimativa, não é rótulo da loja'},
      estimate:{
        confidence:'low',servingLabel:'1 copo inteiro de 500 ml',
        assumptions:'Base: 300 g açaí com guaraná + 90 g creme Ninho + 15 g raspas brancas. Variação: 250–350 g açaí, 60–120 g creme, 10–25 g chocolate.',
        central:{energyKcal:814.4,proteinG:9.9,carbsG:132.8,fatG:26.8},
        low:{energyKcal:615.4,proteinG:7,carbsG:100.8,fatG:20.3},
        high:{energyKcal:1040.8,proteinG:13.1,carbsG:167.8,fatG:34.9},
      },
      portions:[p('whole','1 copo inteiro (500 ml)',null,1),p('half','½ copo (aprox. 250 ml, divisão proporcional)',null,0.5)],
    },
    {
      id:'local:doce-cascao-acai-trufado-preto-500ml',
      name:'Doce Cascão — Açaí trufado Preto 500 ml',category:'Sobremesas',
      aliases:['açaí','acai','trufado','preto','avelã','avela','doce cascao','doce cascão','sorveteria'],preparation:'other',
      note:'Estimativa não oficial. Açaí com creme de avelã em camadas e raspas de chocolate. O copo tem 500 ml; peso e receita não foram informados.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      source:{name:'Estimativa nutricional independente',reference:'Vitafrut, Nutella (referência), Nestlé chocolate; ver docs/acai-estimates.md',license:'Estimativa, não é rótulo da loja'},
      estimate:{
        confidence:'low',servingLabel:'1 copo inteiro de 500 ml',
        assumptions:'Base: 300 g açaí com guaraná + 90 g creme de avelã + 15 g raspas de chocolate ao leite. Variação: 250–350 g açaí, 60–120 g creme, 10–25 g chocolate.',
        central:{energyKcal:1003.4,proteinG:8.9,carbsG:134.3,fatG:46.9},
        low:{energyKcal:741.4,proteinG:6.4,carbsG:101.8,fatG:33.7},
        high:{energyKcal:1292.2,proteinG:11.8,carbsG:169.6,fatG:61.8},
      },
      portions:[p('whole','1 copo inteiro (500 ml)',null,1),p('half','½ copo (aprox. 250 ml, divisão proporcional)',null,0.5)],
    },
    {
      id:'local:doce-cascao-adicional-ninho',
      name:'Adicional de creme Ninho (20 g)',category:'Adicionais',
      aliases:['adicional','ninho','creme ninho','recheio ninho'],preparation:'other',
      note:'Registrar à parte somente se você adicionou creme extra. 20 g são uma hipótese, não a porção medida pela loja.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      source:{name:'Estimativa por ingrediente',reference:'Recheio Ninho Nestlé Professional; consultar docs/acai-estimates.md',license:'Estimativa, não é rótulo da loja'},
      estimate:{
        confidence:'low',servingLabel:'1 colher estimada de 20 g',
        assumptions:'Referência de recheio Ninho (330 kcal/100 g); quantidade aproximada 20 g, intervalo 15–25 g.',
        central:{energyKcal:66,proteinG:1.5,carbsG:11.2,fatG:1.7},
        low:{energyKcal:49.5,proteinG:1.1,carbsG:8.4,fatG:1.3},
        high:{energyKcal:82.5,proteinG:1.9,carbsG:14,fatG:2.1},
      },
      portions:[p('extra','1 adicional estimado (aprox. 20 g)',null,1)],
    },
    {
      id:'local:doce-cascao-adicional-avela',
      name:'Adicional de creme de avelã (20 g)',category:'Adicionais',
      aliases:['adicional','avelã','avela','creme avelã','creme avela'],preparation:'other',
      note:'Registrar à parte somente se adicionou creme extra. Referência de creme de avelã tipo Nutella; produto da loja pode variar.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      source:{name:'Estimativa por ingrediente',reference:'Informação nutricional Nutella Brasil; consultar docs/acai-estimates.md',license:'Estimativa, não é rótulo da loja'},
      estimate:{
        confidence:'low',servingLabel:'1 colher estimada de 20 g',
        assumptions:'Referência de creme de avelã (542 kcal/100 g); quantidade aproximada 20 g, intervalo 15–25 g.',
        central:{energyKcal:108.4,proteinG:1.3,carbsG:11.6,fatG:6.2},
        low:{energyKcal:81.3,proteinG:0.9,carbsG:8.7,fatG:4.7},
        high:{energyKcal:135.5,proteinG:1.6,carbsG:14.5,fatG:7.8},
      },
      portions:[p('extra','1 adicional estimado (aprox. 20 g)',null,1)],
    },

    {
      id:'photo:itambe-zero-morango-200g',name:'Itambé zero lactose morango, pote 200 g',category:'Laticínios',
      aliases:['itambe','itambé','iogurte','morango','zero lactose'],preparation:'other',
      note:'Informações mostradas na captura enviada: 200 g = 52 kcal, 6 g de proteína, 7 g de carboidratos, 0 g de gorduras. Confira a embalagem ao recomprar.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      nutrientsPerServing:{energyKcal:52,proteinG:6,carbsG:7,fatG:0},
      source:{name:'Captura enviada pelo usuário',reference:'Iogurte Itambé zero lactose morango, porção 200 g',license:'Valores transcritos de imagem pessoal'},
      portions:[p('pack','1 pote (200 g)',200)],
    },
    {
      id:'photo:piracanjuba-proforce-banoffee-250ml',name:'Piracanjuba PRO FORCE Banoffee, 250 ml',category:'Bebidas proteicas',
      aliases:['pro force','proforce','piracanjuba','banoffee','bebida proteica'],preparation:'other',
      note:'Informações mostradas na captura enviada: 250 ml = 170 kcal, 23 g de proteína, 17 g de carboidratos e 1 g de gorduras. Volume não foi convertido em gramas.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      nutrientsPerServing:{energyKcal:170,proteinG:23,carbsG:17,fatG:1},
      source:{name:'Captura enviada pelo usuário',reference:'PRO FORCE Banoffee Piracanjuba, porção 250 ml',license:'Valores transcritos de imagem pessoal'},
      portions:[p('pack','1 unidade (250 ml)',null)],
    },
    {
      id:'growth:whey-unknown',name:'Whey Growth — confirmar linha e sabor',category:'Suplementos',
      aliases:['whey','growth','proteina','suplemento'],preparation:'other',
      note:'Atalho sem macronutrientes. A composição e a dose dependem da versão e do sabor; confira o rótulo.',
      nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},
      source:{name:'Produto informado pelo usuário',reference:'Whey Growth, versão e sabor pendentes',license:'Registro pessoal'},
      portions:[p('dose','1 dose, peso a confirmar',null)],
    },
    {
      id:'ref:generic-169757',name:'Arroz branco cozido (sem óleo)',category:'Refeição',
      aliases:['arroz','arroz branco','rice'],preparation:'cooked',fdc:169757,
      note:'Arroz cozido em água, sem sal e sem óleo. Preparações caseiras podem variar.',
      nutrientsPer100g:{energyKcal:130,proteinG:2.69,carbsG:28.2,fatG:0.28},
      portions:[p('spoon','1 colher de sopa cheia (aprox. 25 g)',25),p('serve','1 colher de servir (aprox. 45 g)',45),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-173735',name:'Feijão-preto cozido (grãos, sem caldo)',category:'Refeição',
      aliases:['feijao','feijão','feijao preto','black beans'],preparation:'cooked',fdc:173735,
      note:'Grãos cozidos sem sal; não representa concha de feijão com caldo, óleo ou temperos.',
      nutrientsPer100g:{energyKcal:132,proteinG:8.86,carbsG:23.71,fatG:0.54},
      portions:[p('spoon','1 colher de sopa de grãos (aprox. 20 g)',20),p('ladle','1 concha de grãos (aprox. 90 g)',90),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-171477',name:'Peito de frango assado, sem pele',category:'Proteínas',
      aliases:['frango','peito de frango','chicken'],preparation:'cooked',fdc:171477,
      note:'Carne assada sem pele. Não contempla óleo adicionado, molho ou empanamento.',
      nutrientsPer100g:{energyKcal:165,proteinG:31,carbsG:0,fatG:3.57},
      portions:[p('small','1 porção menor (aprox. 80 g)',80),p('medium','1 filé médio (aprox. 120 g)',120),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-173424',name:'Ovo cozido',category:'Proteínas',
      aliases:['ovo','ovos','ovo de galinha','egg'],preparation:'cooked',fdc:173424,
      note:'Ovo inteiro cozido, sem gordura acrescentada. Não equivale a ovo frito.',
      nutrientsPer100g:{energyKcal:155,proteinG:12.6,carbsG:1.12,fatG:10.6},
      portions:[p('one','1 ovo grande sem casca (aprox. 50 g)',50),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-173944',name:'Banana crua (polpa)',category:'Frutas',
      aliases:['banana','banana nanica','banana prata','fruit'],preparation:'raw',fdc:173944,
      note:'Referência genérica; espécies e tamanhos vendidos no Brasil podem ter composição diferente.',
      nutrientsPer100g:{energyKcal:89,proteinG:1.09,carbsG:22.8,fatG:0.33},
      portions:[p('small','1 unidade pequena, sem casca (aprox. 80 g)',80),p('medium','1 unidade média, sem casca (aprox. 118 g)',118),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-169705',name:'Aveia em flocos seca',category:'Cereais',
      aliases:['aveia','oats','flocos'],preparation:'raw',fdc:169705,
      note:'Flocos secos; se misturar leite, água ou outros ingredientes, registre separadamente.',
      nutrientsPer100g:{energyKcal:389,proteinG:16.9,carbsG:66.3,fatG:6.9},
      portions:[p('spoon','1 colher de sopa (aprox. 10 g)',10),p('two','2 colheres de sopa (aprox. 20 g)',20),p('100g','100 g',100)],
    },
    {
      id:'ref:generic-171265',name:'Leite integral (referência USDA)',category:'Laticínios',
      aliases:['leite','leite integral','milk'],preparation:'other',fdc:171265,
      note:'Composição de referência de 3,25% de gordura. Prefira o rótulo da marca brasileira quando disponível.',
      nutrientsPer100g:{energyKcal:61,proteinG:3.15,carbsG:4.8,fatG:3.25},
      portions:[p('cup','1 copo (aprox. 200 g, volume não aferido)',200),p('small','1 xícara menor (aprox. 100 g)',100),p('100g','100 g',100)],
    },
  ].map(row=>({...row,source:row.source||source(row.fdc)})).concat(tacoFoods,sweetFoods,growthFoods,drinkFoods,partyFoods,holidaySweetFoods,cafeMenuFoods,junkFoods,extraMeatFoods,photographedSnackFoods,photographedPackagedFoods);
  if (!N || foods.some(food=>!N.validFood(food))) throw new Error('Catálogo alimentar incompatível.');
  const normalize = value => String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const find = id => foods.find(food=>food.id===id)||null;
  const search = query => {
    const term=normalize(query);
    return foods.filter(food=>normalize([food.name,...food.aliases].join(' ')).includes(term));
  };

  // Display order, not a dietary recommendation or a user-specific consumption log.
  // Branded products already in the offline catalogue appear before generic foods.
  const GROWTH_TOP_IDS=[
    'growth:official:top-natural','growth:official:100-chocolate','growth:official:100-baunilha',
    'growth:official:100-morango','growth:official:isolate-natural','growth:official:hydro-natural',
    'growth:official:3w-chocolate','growth:official:zero-natural','growth:official:medium-natural',
    'growth:official:basic-natural','growth:official:daily-doce-de-leite',
    'growth:official:daily-baunilha','growth:official:daily-zero-chocolate',
    'growth:official:daily-zero-doce-de-leite','growth:official:gourmet-tiramisu',
    'growth:official:sache-natural'];
  const DRINK_SUGGESTIONS=['drink:cafe-coado-sem-acucar','drink:itambe-uht-desnatado','drink:itambe-uht-integral','drink:monster-zero-sugar-473ml','drink:monster-ultra-white-473ml'];
  const mealFirst={
    breakfast:['photo:itambe-zero-morango-200g','photo:piracanjuba-proforce-banoffee-250ml',
      'growth:whey-unknown',...GROWTH_TOP_IDS,'taco:2011:53','photo:pao-forma-tradicional-50g','photo:hamburguer-frango-56g','taco:2011:140','ref:generic-173424','taco:2011:533','ref:generic-173944','ref:generic-169705','ref:generic-171265',...DRINK_SUGGESTIONS],
    lunch:['ref:generic-169757','taco:2011:561','photo:hamburguer-frango-56g','taco:2011:346','taco:2011:401','taco:2011:93','tbca:BRC0474F','tbca:BRC0898F','tbca:BRC0137G','tbca:BRC0941F','ref:generic-171477','taco:2011:429','taco:2011:539'],
    snack:['recipe:hamburgao-assado-carne-presunto-2026','recipe:joelho-frango-assado-2026','recipe:doce-amendoim-caseiro','tbca:BRC0100F','photo:pao-forma-tradicional-50g','photo:hamburguer-frango-56g','recipe:brigadeiro-caseiro','recipe:brigadeiro-morango','taco:2011:16','photo:itambe-zero-morango-200g','photo:piracanjuba-proforce-banoffee-250ml',
      'growth:whey-unknown',...GROWTH_TOP_IDS,'taco:2011:140','taco:2011:386','ref:generic-173944','ref:generic-169705',
      'local:doce-cascao-acai-trufado-branco-500ml','local:doce-cascao-acai-trufado-preto-500ml',...DRINK_SUGGESTIONS],
    dinner:['recipe:hamburgao-assado-carne-presunto-2026','ref:generic-169757','taco:2011:561','photo:hamburguer-frango-56g','photo:pao-forma-tradicional-50g','taco:2011:346','taco:2011:401','taco:2011:93','tbca:BRC0474F','tbca:BRC0898F','tbca:BRC0137G','tbca:BRC0941F','taco:2011:538','taco:2011:429'],
    supper:['photo:itambe-zero-morango-200g','photo:piracanjuba-proforce-banoffee-250ml',
      'ref:generic-171265',...GROWTH_TOP_IDS,'growth:whey-unknown',...DRINK_SUGGESTIONS]
  };
  function orderedForMeal(mealType){
    const ids=mealFirst[mealType]||mealFirst.breakfast;
    const ranking=new Map(ids.map((id,i)=>[id,i]));
    return foods.slice().sort((a,b)=>(ranking.get(a.id)??999)-(ranking.get(b.id)??999));
  }
  // Copy estimates into each entry so catalogue updates cannot rewrite past records.
  function copyEstimate(estimate, factor=1, digits=null) {
    // Snapshot copies must not round a per-gram estimate or coerce unknowns to zero.
    return {
      confidence:estimate.confidence,servingLabel:estimate.servingLabel,
      assumptions:estimate.assumptions,
      ...Object.fromEntries(['low','central','high'].map(group=>[group,
        Object.fromEntries(N.NUTRIENTS.map(key=>[key,
          estimate[group][key]===null?null:digits===null?estimate[group][key]*factor:
          Math.round(estimate[group][key]*factor*(10**digits))/(10**digits)]))])),
    };
  }
  function makeItem(foodId,portionId,count,makeId) {
    const food=find(foodId),qty=Number(count);
    if(!food || !Number.isFinite(qty) || qty<=0 || qty>10000 || typeof makeId!=='function')return null;
    const portion=food.portions.find(row=>row.id===portionId);
    if(portionId==='custom' && ((food.nutrientsPerServing&&!food.servingPortionId)||food.nutrientsPerMl||(food.estimate&&!food.estimateGramsBase)))return null;
    if(portionId==='customMl'&&!food.nutrientsPerMl)return null;
    if(!['custom','customMl'].includes(portionId)&&!portion)return null;
    const liquid=!!food.nutrientsPerMl;
    const grams=liquid?null:portionId==='custom'?qty:(portion.grams==null?null:Math.round(qty*portion.grams*100)/100);
    const mlPerPortion=liquid?Number(food.portions[0].label.split(' ')[0]):null;
    if(grams!==null && (grams<=0||grams>10000))return null;
    const item={
      id:makeId('item'),foodId:food.id,label:food.name,
      quantity:liquid?(portionId==='customMl'?qty:portionId==='half'?(mlPerPortion/2)*qty:portionId==='100ml'?100*qty:mlPerPortion*qty):portionId==='custom'?grams:qty,
      unit:liquid?'ml':portionId==='custom'?'g':'portion',grams,
      nutrientsPer100g:{...food.nutrientsPer100g},
      ...(liquid?{nutrientsPerMl:{...food.nutrientsPerMl}}:{}),
      ...(food.nutrientsPerServing&&(!food.servingPortionId||portionId===food.servingPortionId)?{nutrientsPerServing:{...food.nutrientsPerServing}}:{}),
      ...(food.estimate?{estimate:copyEstimate(food.estimate,portionId==='custom'?1/food.estimateGramsBase:(portion?.factor??1),portionId==='custom'?5:1)}:{}),
      source:{...food.source},
    };
    return N.validEntry({id:'validation',date:'2026-11-14',mealType:'other',items:[item]})?item:null;
  }
  function makeFavorite(entry,archive,name,makeId) {
    if(!N.validEntry(entry)||!N.validArchive(archive)||typeof makeId!=='function')return null;
    const built=[],foodsToAdd=[];
    for(const item of entry.items) {
      // Freeze the entry's composition in personal foods, including user corrections.
      let food=find(item.foodId)||archive.foods.find(f=>f.id===item.foodId);
      if(food && (JSON.stringify(food.nutrientsPer100g)!==JSON.stringify(item.nutrientsPer100g)||JSON.stringify(food.source)!==JSON.stringify(item.source)||food.name!==item.label))food=null;
      if(!food) {
        food={
          id:makeId('personal-food'),name:item.label,preparation:'other',
          nutrientsPer100g:{...item.nutrientsPer100g},
          ...(item.nutrientsPerMl?{nutrientsPerMl:{...item.nutrientsPerMl}}:{}),
          ...(item.estimate?{estimate:copyEstimate(item.estimate)}:{}),
          source:item.source?{...item.source}:{name:'Registro pessoal',reference:'Sem composição nutricional verificada',license:'Uso pessoal'},
        };
        if(!N.validFood(food))return null;
        foodsToAdd.push(food);
      }
      built.push({id:makeId('preset'),foodId:food.id,
        quantity:item.quantity,unit:item.unit,grams:item.grams,
        ...(item.nutrientsPerMl?{nutrientsPerMl:{...item.nutrientsPerMl}}:{}),
        ...(item.nutrientsPerServing?{nutrientsPerServing:{...item.nutrientsPerServing}}:{}),
        ...(item.estimate?{estimate:copyEstimate(item.estimate)}:{}),
      });
    }
    const title=(String(name??'').trim()||entry.items.map(item=>item.label).join(' + ')).slice(0,120);
    const favorite={id:makeId('favorite'),name:title,mealType:entry.mealType,items:built};
    return N.validTemplate(favorite)?{favorite,foodsToAdd}:null;
  }
  function fromFavorite(favorite,date,archive,makeId) {
    if(!N.validTemplate(favorite)||!N.validArchive(archive)||!N.dateOk(date)||typeof makeId!=='function')return null;
    const items=favorite.items.map(item=>{
      const food=find(item.foodId)||archive.foods.find(f=>f.id===item.foodId);
      return food?{
        id:makeId('item'),foodId:food.id,label:food.name,
        quantity:item.quantity,unit:item.unit,grams:item.grams,
        nutrientsPer100g:{...food.nutrientsPer100g},
        ...(item.nutrientsPerMl?{nutrientsPerMl:{...item.nutrientsPerMl}}:(food.nutrientsPerMl?{nutrientsPerMl:{...food.nutrientsPerMl}}:{})),
        ...(item.nutrientsPerServing?{nutrientsPerServing:{...item.nutrientsPerServing}}:(food.nutrientsPerServing&&!food.servingPortionId?{nutrientsPerServing:{...food.nutrientsPerServing}}:{})),
        ...(item.estimate?{estimate:copyEstimate(item.estimate)}:{}),
        source:{...food.source},
      }:null;
    });
    if(items.some(item=>!item))return null;
    const entry={id:makeId('meal'),date,
      mealType:N.MEALS.includes(favorite.mealType)?favorite.mealType:'other',
      time:null,notes:'',items};
    return N.validEntry(entry)?entry:null;
  }

  // The advertised number of servings is never used to infer how much a person ate.
  // Weights are explicitly editable assumptions. Each component is estimated separately,
  // and is not allowed into observedTotals as a verified amount.
  const SHARED_PRESETS=[
    {
      id:'trono-dos-reis',name:'Trono dos Reis — batata, nuggets e calabresa',
      note:'Exemplo de composição a partir da imagem e da descrição: os pesos NÃO foram informados pelo restaurante. Ajuste antes de registrar.',
      components:[
        {foodId:'taco:2011:93',label:'Batata frita',wholeGrams:300},
        {foodId:'tbca:BRC0474F',label:'Nuggets fritos (aprox. 8 unidades de 25 g)',wholeGrams:200},
        {foodId:'tbca:BRC0898F',label:'Calabresa fatiada',wholeGrams:160},
        {foodId:'tbca:BRC0137G',label:'Molho com cheddar',wholeGrams:100},
        {foodId:'tbca:BRC0941F',label:'Bacon',wholeGrams:70}
      ]
    },
    {
      id:'batata-cheddar-bacon',name:'Batata com cheddar e bacon',
      note:'Modelo de porção de lanchonete. Os pesos são exemplos; edite de acordo com o que foi servido.',
      components:[
        {foodId:'taco:2011:93',label:'Batata frita',wholeGrams:250},
        {foodId:'tbca:BRC0137G',label:'Molho com cheddar',wholeGrams:70},
        {foodId:'tbca:BRC0941F',label:'Bacon',wholeGrams:50}
      ]
    },
    {
      id:'nuggets-compartilhados',name:'Porção de nuggets',
      note:'Peso por unidade é apenas ilustrativo (aprox. 25 g). Se puder, informe a massa real.',
      components:[{foodId:'tbca:BRC0474F',label:'Nuggets fritos (aprox. 8 unidades)',wholeGrams:200}]
    },
    {
      id:'calabresa-compartilhada',name:'Porção de calabresa',
      note:'Peso e preparo dependem do restaurante. Edite a quantidade da porção servida.',
      components:[{foodId:'tbca:BRC0898F',label:'Calabresa fatiada',wholeGrams:200}]
    }
  ];
  function makeSharedPortion(presetId,rows,makeId){
    const preset=SHARED_PRESETS.find(p=>p.id===presetId);
    if(!preset||!Array.isArray(rows)||rows.length!==preset.components.length||typeof makeId!=='function')return null;
    const items=[];let wholeGrams=0,consumedGrams=0;
    for(let idx=0;idx<preset.components.length;idx++){
      const part=preset.components[idx],row=rows[idx],food=find(part.foodId);
      if(!food||!row||row.foodId!==part.foodId)return null;
      const whole=Number(row.totalGrams),mine=Number(row.myGrams);
      if(!Number.isFinite(whole)||!Number.isFinite(mine)||whole<0||whole>10000||
          mine<0||mine>whole||mine>10000)return null;
      wholeGrams+=whole;consumedGrams+=mine;
      if(mine===0)continue;
      if(mine<0.001||N.NUTRIENTS.some(k=>!Number.isFinite(food.nutrientsPer100g[k])))return null;
      const perGram=Object.fromEntries(N.NUTRIENTS.map(k=>[k,food.nutrientsPer100g[k]/100]));
      const scale=(n,m)=>Number((n*m).toFixed(5));
      const assumptions='Peso total informado/estimado: '+whole+' g; minha parte: '+mine+
        ' g. TBCA usada como referência, sem receita/rótulo da loja. Faixa heurística ±40% sobre a composição; não é intervalo estatístico.';
      items.push({
        id:makeId('item'),foodId:food.id,
        label:part.label+' — '+preset.name+' (estimativa)',
        quantity:mine,unit:'g',grams:null,
        nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
        source:{
          name:'TBCA + quantidade informada/estimada',
          reference:food.source.reference,
          license:'Registro aproximado; não é informação oficial do restaurante'
        },
        estimate:{
          confidence:'low',servingLabel:'1 g da quantidade informada',
          assumptions,
          low:Object.fromEntries(N.NUTRIENTS.map(k=>[k,scale(perGram[k],0.6)])),
          central:Object.fromEntries(N.NUTRIENTS.map(k=>[k,scale(perGram[k],1)])),
          high:Object.fromEntries(N.NUTRIENTS.map(k=>[k,scale(perGram[k],1.4)]))
        }
      });
    }
    if(!items.length||items.length>30||
       !N.validEntry({id:'shared-preview',date:'2026-11-15',mealType:'other',items}))return null;
    return {items,wholeGrams:Math.round(wholeGrams*100)/100,consumedGrams:Math.round(consumedGrams*100)/100,preset};
  }
  const api={VERSION:1,foods,find,search,orderedForMeal,makeItem,makeFavorite,fromFavorite,SHARED_PRESETS,makeSharedPortion};
  root.ForjaNutritionCatalog=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
