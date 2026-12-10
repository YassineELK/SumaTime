export function budgetHealth({actual,forecast,goal,target,warnings=0}:{actual?:number|null;forecast:number|null;goal:number|null;target?:number|null;warnings?:number}) {
 if(actual!=null&&goal!=null&&actual>goal)return {tone:'risk',label:'Déjà dépassé'};
 if(forecast!=null&&goal!=null&&forecast>goal)return {tone:'risk',label:'Dépassement prévu'};
 if(forecast!=null&&target!=null&&forecast>target)return {tone:'watch',label:'Repère de gestion dépassé'};
 if(warnings)return {tone:'watch',label:'À vérifier'};
 if(forecast==null||goal==null)return {tone:'watch',label:'À préciser'};
 return {tone:'good',label:'Dans la trajectoire'};
}
