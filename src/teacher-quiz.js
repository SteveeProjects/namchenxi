import {englishBank,literatureBank} from './teacher-question-bank.js';
import {englishQuestions} from './npc-policy.js';
import {questions} from './literature-questions.js';
import {seedNumber,shuffled} from './investigation-state.js';

export const quizLength=5;
const bank={thao:literatureBank,huong:englishBank};
const legacy={thao:questions,huong:englishQuestions};
const entries=new Map(Object.values(bank).flat().map(entry=>[entry[0],entry]));
const legacyId=(teacher,index)=>teacher+'-legacy-'+index;

function questionEntry(teacher,id){
  const row=entries.get(id);
  if(row&&bank[teacher].includes(row))return row;
  if(typeof id!=='string'||!id.startsWith(teacher+'-legacy-'))return null;
  const raw=id.slice((teacher+'-legacy-').length);
  if(!/^\d+$/.test(raw))return null;
  const question=legacy[teacher][Number(raw)];
  return question?[id,'legacy',...question]:null;
}

export function newQuiz(state,teacher){
  if(!state.quizHistory||typeof state.quizHistory!=='object'||Array.isArray(state.quizHistory))state.quizHistory={};
  const rows=bank[teacher].length>=quizLength?bank[teacher]:[...bank[teacher],
    ...legacy[teacher].map((question,index)=>[legacyId(teacher,index),'legacy',...question])];
  let seen=new Set(Array.isArray(state.quizHistory[teacher])?state.quizHistory[teacher]:[]);
  const chosen=[];
  const topics=new Set();
  // English papers mix terminology, at least one grammar item, reading and dialogue
  // while those topics still have unseen items.
  const preferred=teacher==='huong'?['vocabulary','grammar','reading','dialogue']:[];
  const topicOf=row=>['verb-patterns','passive','tenses','connectors'].includes(row[1])?'grammar':row[1];
  const counter=Number.isSafeInteger(state.quizSerial)?state.quizSerial:0;
  state.quizSerial=counter+1;
  const order=shuffled(rows,seedNumber(state.investigation.seed,teacher+':'+counter));
  while(chosen.length<quizLength){
    const unseen=order.filter(row=>!seen.has(row[0])&&!chosen.includes(row[0]));
    if(!unseen.length){seen=new Set(chosen);topics.clear();continue;}
    const desired=preferred.find(topic=>!topics.has(topic)&&unseen.some(row=>topicOf(row)===topic));
    const next=unseen.find(row=>desired?topicOf(row)===desired:!topics.has(row[1]))??unseen[0];
    chosen.push(next[0]);seen.add(next[0]);topics.add(next[1]);topics.add(topicOf(next));
  }
  state.quizHistory[teacher]=[...seen];
  return chosen;
}

export function restoreQuiz(state,teacher,saved,answered){
  if(Array.isArray(saved.ids)&&saved.ids.length===quizLength&&new Set(saved.ids).size===quizLength
    &&saved.ids.every(id=>questionEntry(teacher,id)))return saved.ids.slice();
  if(!Object.hasOwn(saved,'ids')){
    // Old Literature saves stored the index of the next displayed question.
    const size=legacy[teacher].length;
    const index=Number.isInteger(saved.index)?Math.max(0,Math.min(size-1,saved.index)):0;
    const start=teacher==='thao'?(index-Math.min(answered,quizLength-1)+size)%size:0;
    return Array.from({length:quizLength},(_,i)=>legacyId(teacher,(start+i)%size));
  }
  return newQuiz(state,teacher);
}

export function quizQuestion(state,teacher,id){
  const [,topic,text,options,answer]=questionEntry(teacher,id)??bank[teacher][0]??questionEntry(teacher,legacyId(teacher,0));
  if(topic==='legacy')return [text,options,answer];
  const order=shuffled(options.map((_,i)=>i),seedNumber(state.investigation.seed,id));
  return [text,order.map(index=>options[index]),order.indexOf(answer)];
}
