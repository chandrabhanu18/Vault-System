#!/usr/bin/env sh
set -e

RPC_HOST=blockchain
RPC_PORT=8545
RPC_URL="http://${RPC_HOST}:${RPC_PORT}"

echo "Waiting for RPC ${RPC_URL}..."
until curl -sS ${RPC_URL} >/dev/null 2>&1; do
	sleep 1
done

echo "RPC available. Installing dependencies..."
npm install

echo "Compiling contracts..."
npx hardhat compile

echo "Deploying contracts to ${RPC_URL}..."
npx hardhat run --network localhost scripts/deploy.js

echo "Deployment complete. Exiting container." 
