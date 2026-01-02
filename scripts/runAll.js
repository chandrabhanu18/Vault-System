async function main() {
  const [deployer, depositor, caller, recipient] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  console.log('Deployer:', deployer.address);
  console.log('Chain ID:', network.chainId);

  const AuthorizationManager = await ethers.getContractFactory('AuthorizationManager');
  const auth = await AuthorizationManager.deploy(deployer.address);
  await auth.deployed();

  const SecureVault = await ethers.getContractFactory('SecureVault');
  const vault = await SecureVault.deploy(auth.address);
  await vault.deployed();

  console.log('AuthorizationManager:', auth.address);
  console.log('SecureVault:', vault.address);

  const fs = require('fs');
  const out = { chainId: network.chainId, authorizationManager: auth.address, secureVault: vault.address };
  fs.writeFileSync('deployments.json', JSON.stringify(out, null, 2));
  console.log('Wrote deployments.json');

  // Deposit 5 ETH from depositor
  await depositor.sendTransaction({ to: vault.address, value: ethers.utils.parseEther('5') });
  console.log('Deposited 5 ETH into vault');

  const amount = ethers.utils.parseEther('1');
  const nonce = 1;

  const message = ethers.utils.solidityKeccak256(
    ['address', 'uint256', 'address', 'uint256', 'uint256'],
    [vault.address, network.chainId, recipient.address, amount, nonce]
  );

  const signature = await deployer.signMessage(ethers.utils.arrayify(message));

  // caller triggers withdrawal to recipient
  await vault.connect(caller).withdraw(recipient.address, amount, nonce, signature);
  console.log('Withdrawal successful');

  // replay attempt
  try {
    await vault.connect(caller).withdraw(recipient.address, amount, nonce, signature);
    console.log('Replay unexpectedly succeeded');
  } catch (err) {
    console.log('Replay protection confirmed:', err.message.split('\n')[0]);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
