import { importSql, rollbackSql } from './contentSql.js'
import { productionSql } from './productionSql.js'

const mode = process.argv[2]
if (mode === 'import') process.stdout.write(importSql)
else if (mode === 'rollback') process.stdout.write(rollbackSql)
else if (mode === 'production') process.stdout.write(productionSql)
else {
  console.error('Uso: node supabase/content.mjs import|rollback|production')
  process.exitCode = 1
}
