import { ethers } from "ethers";

// 👶 connect wallet
export const connectWallet = async () => {
  if (!window.ethereum) {
    alert("Install MetaMask");
    return null;
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);

  const signer = await provider.getSigner();

  return signer;
};

// 👶 send payment
export const payContractor = async (contractAddress, contractorAddress, amountETH) => {
  const signer = await connectWallet();

  const abi = [
    "function payContractor(address payable _to) public payable"
  ];

  const contract = new ethers.Contract(contractAddress, abi, signer);

  const tx = await contract.payContractor(contractorAddress, {
    value: ethers.parseEther(amountETH)
  });

  await tx.wait();

  return tx.hash;
};