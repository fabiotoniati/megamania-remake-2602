# Script para conectar o repositório local ao remoto do GitHub

# 1. Renomeia a branch atual para 'main' (padrão profissional)
git branch -M main

# 2. Adiciona o repositório remoto
git remote add origin https://github.com/fabiotoniati/megamania-remake-2602.git

# 3. Faz o push inicial
# Nota: Será solicitado login se não estiver configurado
git push -u origin main
