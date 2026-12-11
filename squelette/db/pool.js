const { Pool, types } = require('pg');
types.setTypeParser(1082, (texte)=>texte);

const pool = new Pool();
module.exports = pool;