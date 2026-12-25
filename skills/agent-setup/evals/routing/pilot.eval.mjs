import {suite as h} from './handoff.eval.mjs';
import {suite as s} from './study.eval.mjs';
export const suite = {...h,id:'routing-pilot-c2',cases:[...h.cases.filter(c=>c.id==='candidate-correction'),...s.cases.filter(c=>c.id==='generated-candidate-miss'||c.id==='root-candidate-miss')]};
