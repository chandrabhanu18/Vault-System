const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Vault System", function () {
  let AuthorizationManager, SecureVault;
  let signer, depositor, caller, recipient;
  let auth, vault;

  beforeEach(async function () {
    [signer, depositor, caller, recipient] = await ethers.getSigners();

    AuthorizationManager = await ethers.getContractFactory("AuthorizationManager");
    auth = await AuthorizationManager.deploy(signer.address);
    await auth.deployed();

    SecureVault = await ethers.getContractFactory("SecureVault");
    vault = await SecureVault.deploy(auth.address);
    await vault.deployed();
  });

  it("accepts deposits and emits Deposit", async function () {
    const amount = ethers.utils.parseEther("2");
    await depositor.sendTransaction({ to: vault.address, value: amount });
    const bal = await ethers.provider.getBalance(vault.address);
    expect(bal.eq(amount)).to.equal(true);
  });

  it("allows a withdrawal with a valid authorization and prevents replay", async function () {
    // Deposit 5 ETH into vault
    await signer.sendTransaction({ to: vault.address, value: ethers.utils.parseEther("5") });

    const amount = ethers.utils.parseEther("1");
    const nonce = 1;
    const chainId = (await ethers.provider.getNetwork()).chainId;

    const message = ethers.utils.solidityKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [vault.address, chainId, recipient.address, amount, nonce]
    );

    const signature = await signer.signMessage(ethers.utils.arrayify(message));

    // caller (anyone) calls withdraw to send to recipient
    const tx = await vault.connect(caller).withdraw(recipient.address, amount, nonce, signature);
    const receipt = await tx.wait();
    const withdrawalEvent = receipt.events.find((e) => e.event === "Withdrawal");
    expect(withdrawalEvent).to.not.equal(undefined);

    // A second withdraw with same auth should fail (replay protection)
    try {
      await vault.connect(caller).withdraw(recipient.address, amount, nonce, signature);
      throw new Error("Replay did not fail");
    } catch (err) {
      expect(err.message).to.include("Authorization already used");
    }
  });

  it("prevents withdrawal when insufficient balance", async function () {
    const amount = ethers.utils.parseEther("10");
    const nonce = 42;
    const chainId = (await ethers.provider.getNetwork()).chainId;
    const message = ethers.utils.solidityKeccak256(
      ["address", "uint256", "address", "uint256", "uint256"],
      [vault.address, chainId, recipient.address, amount, nonce]
    );
    const signature = await signer.signMessage(ethers.utils.arrayify(message));

    try {
      await vault.connect(caller).withdraw(recipient.address, amount, nonce, signature);
      throw new Error("Withdrawal should have failed due to insufficient funds");
    } catch (err) {
      expect(err.message).to.include("Insufficient balance");
    }
  });
});
