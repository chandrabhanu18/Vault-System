async function main() {
  const [signer] = await ethers.getSigners();

  const vault = await ethers.getContractAt(
    "SecureVault",
    "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
  );

  // Deposit 5 ETH
  await signer.sendTransaction({
    to: vault.address,
    value: ethers.utils.parseEther("5")
  });

  console.log("Deposited 5 ETH");

  const recipient = signer.address;
  const amount = ethers.utils.parseEther("1");
  const nonce = 1;
  const chainId = (await ethers.provider.getNetwork()).chainId;

  const message = ethers.utils.solidityKeccak256(
    ["address", "uint256", "address", "uint256", "uint256"],
    [vault.address, chainId, recipient, amount, nonce]
  );

  const signature = await signer.signMessage(
    ethers.utils.arrayify(message)
  );

  await vault.withdraw(recipient, amount, nonce, signature);

  console.log("Withdrawal successful");

  // Replay attempt (should fail)
  try {
    await vault.withdraw(recipient, amount, nonce, signature);
  } catch {
    console.log("Replay protection works");
  }
}

main().catch(console.error);
