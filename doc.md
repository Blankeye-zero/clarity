# 1. create the repo
mkdir clarity && cd clarity

# 2. initialize
npm init -y

# 3. set module type in package.json
# add "type": "module" so you can use import/export

# 4. install dependencies
npm install madge @babel/parser @babel/traverse glob pg dotenv

# 5. start postgres via docker or simply run command on existing Postgres db
```
docker run -d \
  --name clarity-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=clarity \
  -p 5432:5432 \
  pgvector/pgvector:pg16
```

```
CREATE EXTENSION IF NOT EXISTS vector;
```
use the dependencies/ folder to build and install pgvector onto your existing database.

# 6. create your .env
echo "DATABASE_URL=localhost://postgres:password@localhost:5432/clarity" > .env
