Usuários MOBFIX

===

Cliente - 
firebase-id: "550e8400-e29b-41d4-a716-446655440000"
===

## Cadastrar prestadores de teste

Com a API no ar, na raiz do repositório (Node 22+; use a `apiKey` pública do Firebase de `mobile/src/config/firebase.ts`):

```powershell
$env:FIREBASE_WEB_API_KEY = '<apiKey do Firebase>'
node scripts/cadastrar-prestadores-teste.mjs 30
```

Cria 30 prestadores no Firebase e no banco, com 3 segundos entre cada um. Detalhes, variáveis opcionais e alternativa só em SQL:
seção "Prestadores de teste (script)" do [`api/README.md`](api/README.md).
