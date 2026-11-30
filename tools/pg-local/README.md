# PostgreSQL local (dev)

Binários reais do PostgreSQL 18 para desenvolvimento local, sem instalar nada
no sistema. O cluster de dados fica **fora do Temp do Windows** em:

```
C:\Users\<usuario>\.gerapro-pgdata
```

## Recriar / subir

```powershell
cd tools/pg-local
npm install                      # baixa os binários (versão fixada no package.json)
node node_modules/@embedded-postgres/windows-x64/scripts/hydrate-symlinks.js   # obrigatório no Windows

# subir (foreground — usar shell em background do OpenCode)
& node_modules/@embedded-postgres/windows-x64/native/bin/postgres.exe -D "$env:USERPROFILE\.gerapro-pgdata" -p 5433
```

## Conexão (usada por .env local e ferramentas)

| Item | Valor |
|---|---|
| Host/porta | `localhost:5433` |
| Usuário/senha | `gerapro` / `gerapro_local_2026` |
| Bancos | `gerapro` (dev) · `gerapro_rehearsal` (ensaio) |

> **Por que fora do Temp:** o Temp do Windows é limpo periodicamente — em 16/11/2026
> uma limpeza apagou os binários e até diretórios do cluster antigo. O cluster atual
> (`.gerapro-pgdata`) sobrevive porque está no diretório do usuário; os binários vivem
> aqui (reinstaláveis com `npm install`).
