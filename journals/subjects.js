'use strict';
// Navigation subjects are assigned locally. Original catalog fields remain searchable.
const subjectRules = {
  energy:['能源与催化','batter|electrocatal|photocatal|electrochem|catalys|solar|hydrogen evolution|energy|fuel cell|supercapac|能源|电池|催化'],
  environment:['环境与可持续技术','environment|sustainab|pollut|remediat|carbon capture|water purification|recycl|环境|污染|循环利用|可持续'],
  chemistry:['化学与分子设计','chemistry|supramolecul|photochem|polymeri|organic synthesis|coordination|fluorescen|分子设计|化学|配位'],
  materials:['功能材料与纳米技术','nanomaterial|nanostruct|nanoparticle|materials|graphene|coating|metal.organic framework|polymer|material design|材料|纳米|涂层'],
  sensing:['检测、成像与器件','sensor|sensing|imaging|diagnos|diagnost|wearable|interface|bioelectron|probe|photonic|成像|检测|诊断|传感|器件'],
  data:['计算与数据科学','machine learning|deep learning|artificial intelligence|computational|bioinformatic|omics|neural network|算法|人工智能|机器学习|组学'],
  oncology:['肿瘤与免疫治疗','cancer|tumor|tumour|carcinom|oncolo|car.t.cell|sarcoma|glioma|leukemia|melanoma|lymphoma|immunotherap|肿瘤|癌|免疫治疗'],
  delivery:['药物与递送','drug|delivery|therapeutic cargo|nanomedicin|pharmaco|vaccine|药物|递送|纳米医学|疫苗'],
  life:['生命科学与医学','life science|medicine|disease|cell|tissue|organ|bacter|therapy|protein|microbi|genom|immune|infection|生物|细胞|组织|疾病|医学|治疗'],
  scaffold:['支架与生物制造','scaffold|bioprint|3d print|3d.print|fabrication|electrospin|fibrous|additive manufact|支架|打印|制造|纺丝'],
  hydrogels:['水凝胶与基质','hydrogel|matrix|matrices|alginate|collagen|gelatin|ecm\\b|水凝胶|基质|胶原'],
  bone:['骨、软骨与口腔修复','bone|osteo|cartilage|skeletal|dental|periodont|tooth|tendon|orthop|骨|牙|口腔|肌腱'],
  tissue:['组织修复与再生','regenerat|repair|wound|healing|transplant|tissue engineering|stem cell|再生|修复|创面|愈合|组织工程'],
  immune:['免疫、感染与炎症','immun|inflamm|infect|sepsis|bacter|microbi|antimicrob|virus|viral|免疫|炎症|感染|脓毒|细菌|菌群'],
  surfaces:['材料设计与表界面','alloy|metal|ceramic|surface|coating|nanoparticl|nanomaterial|implant|polymer|composite|materials design|生物材料|合金|表面|涂层|复合|植入'],
  organModel:['器官模型与发育','organ model|brain|intestinal|hepatic|kidney|skin|hair follicle|neural|ear|retinal|lung|cardiac|organogenesis|develop|脑|肠|肝|肾|皮肤|发育'],
  screening:['药物筛选与递送','drug|screening|delivery|pharmaco|药物|筛选|递送'],
  stem:['干细胞与衰老','stem cell|senescen|aging|ageing|pluripotent|干细胞|衰老'],
  chip:['器官芯片与传感','chip|sensor|microfluid|biosens|芯片|传感|微流控'],
  emergency:['创伤、重症与军事医学','trauma|injur|burn|hemorrhag|intensive care|critical|military|battlefield|shock|wound|blast|创伤|损伤|烧伤|重症|军事|战创|应激|休克'],
  circulation:['心血管与代谢','cardi|vascular|atherosclero|diabet|obes|metabol|hypertens|heart|心脏|冠心|血管|血压|心肌|代谢|糖尿病|肥胖'],
  neuro:['神经与精神健康','neuro|brain|stroke|psychiatr|cogniti|alzheimer|depress|parkinson|epilep|神经|脑|认知|抑郁|精神|卒中|睡眠'],
  organs:['呼吸、消化与泌尿疾病','pulmonary|lung|respirat|renal|kidney|hepat|liver|intestinal|gastric|gastro|pancrea|肺|肾|肝|胃|肠|消化|胰'],
  clinical:['临床诊疗与公共卫生','clinical|patient|diagnos|trial|cohort|epidemi|surg|nurs|anesthe|prevention|临床|诊断|患者|病例|流行病|外科|麻醉|预防|护理'],
  molecular:['分子机制与转化医学','genom|gene|protein|molecular|signaling|pathway|cell death|stem cell|rna|分子|基因|蛋白|信号|机制|细胞']
};
const materialSubjects=['bone','scaffold','hydrogels','oncology','delivery','immune','sensing','tissue','surfaces'];
const clinicalSubjects=['emergency','oncology','immune','circulation','neuro','organs','data','clinical','molecular'];
const readingSubjects={
  exploration:['energy','environment','chemistry','materials','sensing','data','oncology','delivery','life'],
  bmemat:materialSubjects,'bioactive-materials':materialSubjects,
  'organoid-research':['bone','screening','oncology','chip','scaffold','hydrogels','stem','organModel','data'],
  mmr:clinicalSubjects,'jiefangjun-yixue-zazhi':clinicalSubjects
};
function subjectIndex(id,articles) {
  const rules=readingSubjects[id].map(key=>[subjectRules[key][0],new RegExp(subjectRules[key][1],'ig')]);
  const results=new Map();
  for(const a of articles){
    const specific=(a.categories||[]).filter(t=>!['Engineering, Biomedical','Materials Science, Biomaterials'].includes(t));
    const fields=[[a.title||'',4],[(a.keywords||[]).join(' '),2],[specific.join(' '),3]];
    let subject='综合与交叉研究',best=0;
    for(const [label,re] of rules){
      // Broad life-science vocabulary should not outweigh a specific disease or technology.
      const weightFactor=label===subjectRules.life[0]?0.3:1;
      const score=weightFactor*fields.reduce((total,[value,weight])=>total+new Set(value.toLowerCase().match(re)||[]).size*weight,0);
      if(score>best){best=score;subject=label;}
    }
    results.set(a,subject);
  }
  return results;
}
