// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QShieldSBT. Soulbound post-quantum creator identity.
/// @notice One badge per wallet. Mint proves an ML-DSA-65 signature through
/// the X Layer native precompile. Badges cannot be transferred or sold.
contract QShieldSBT {
    address public constant ML_DSA_65 = 0x786C617965720000000000000000000000000100;
    struct Identity { bytes32 pqPublicKeyHash; string handle; string tokenName; uint256 mintedAt; }
    mapping(address => Identity) public identities;
    uint256 public totalMinted;
    event Minted(address indexed creator, bytes32 pqPublicKeyHash, string handle, string tokenName);

    function mint(bytes calldata pqPublicKey, bytes calldata pqSignature, bytes calldata statement, string calldata handle, string calldata tokenName) external {
        require(identities[msg.sender].mintedAt == 0, "already minted, soulbound");
        require(bytes(handle).length > 0 && bytes(handle).length <= 64, "bad handle");
        bytes memory input = abi.encodePacked(pqPublicKey, pqSignature, statement);
        (bool ok, bytes memory out) = ML_DSA_65.staticcall(input);
        require(ok && out.length == 32 && abi.decode(out, (uint256)) == 1, "PQ signature invalid");
        bytes32 h = keccak256(pqPublicKey);
        identities[msg.sender] = Identity(h, handle, tokenName, block.timestamp);
        totalMinted++;
        emit Minted(msg.sender, h, handle, tokenName);
    }
    function hasIdentity(address who) external view returns (bool) { return identities[who].mintedAt != 0; }
    // Soulbound: no transfer, approve or burn functions exist by design.
}
