export const genders=['Unspecified','Female','Male','Nonbinary','Agender','Other']
export function genderOf(value='Unspecified'){
 if(!genders.includes(value))throw Error('Choose a listed gender.')
 return value
}
export function pronouns(p){
 return p.gender==='Female'?'she/her':p.gender==='Male'?'he/him':p.gender==='Nonbinary'||p.gender==='Agender'?'they/them':'use the character name'
}
