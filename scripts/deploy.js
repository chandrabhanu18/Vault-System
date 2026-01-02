async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log("Deployer:", deployer.address);
  console.log("Chain ID:", network.chainId);

  const AuthorizationManager = await ethers.getContractFactory("AuthorizationManager");
  const auth = await AuthorizationManager.deploy(deployer.address);
  await auth.deployed();

  const SecureVault = await ethers.getContractFactory("SecureVault");
  const vault = await SecureVault.deploy(auth.address);
  await vault.deployed();

  console.log("AuthorizationManager:", auth.address);
  console.log("SecureVault:", vault.address);
  const fs = require('fs');
  const out = {
    chainId: network.chainId,
    authorizationManager: auth.address,
    secureVault: vault.address
  };
  fs.writeFileSync('deployments.json', JSON.stringify(out, null, 2));
  console.log('Wrote deployments.json');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
