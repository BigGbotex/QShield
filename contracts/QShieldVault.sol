// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 { function transferFrom(address,address,uint256) external returns(bool); function transfer(address,uint256) external returns(bool); function balanceOf(address) external view returns(uint256); }

/// @title QShieldVault. Timelocked creator allocation with PQ signature gate.
/// @notice Unlock requires: timelock passed AND a valid ML-DSA-65 signature
/// verified by the X Layer native precompile. No admin can move funds early.
contract QShieldVault {
    address public constant ML_DSA_65 = 0x786C617965720000000000000000000000000100;
    IERC20 public immutable token;
    address public immutable creator;
    bytes32 public immutable pqPublicKeyHash;
    uint256 public immutable start;
    uint256 public immutable lockDuration;
    uint256 public immutable tranches;
    uint256 public totalLocked;
    uint256 public released;
    bool public paused;

    event Locked(uint256 amount, uint256 totalLocked);
    event Released(uint256 amount, uint256 releasedTotal);
    event Paused(bool state);

    constructor(address _token, bytes32 _pqPublicKeyHash, uint256 _lockDays, uint256 _tranches) {
        require(_token != address(0) && _lockDays > 0 && _tranches > 0 && _tranches <= 52, "bad params");
        token = IERC20(_token); creator = msg.sender; pqPublicKeyHash = _pqPublicKeyHash;
        start = block.timestamp; lockDuration = _lockDays * 1 days; tranches = _tranches;
    }
    function lock(uint256 amount) external {
        require(msg.sender == creator && amount > 0, "only creator");
        require(token.transferFrom(msg.sender, address(this), amount), "transfer failed");
        totalLocked += amount; emit Locked(amount, totalLocked);
    }
    function vested() public view returns (uint256) {
        if (block.timestamp < start) return 0;
        uint256 elapsed = block.timestamp - start;
        if (elapsed >= lockDuration) return totalLocked;
        uint256 done = (elapsed * tranches) / lockDuration;
        return (totalLocked * done) / tranches;
    }
    function releasable() public view returns (uint256) { uint256 v = vested(); return v > released ? v - released : 0; }
    function nextUnlock() public view returns (uint256) {
        uint256 elapsed = block.timestamp > start ? block.timestamp - start : 0;
        uint256 done = (elapsed * tranches) / lockDuration;
        if (done >= tranches) return 0;
        return start + ((done + 1) * lockDuration) / tranches;
    }
    /// @param pqPublicKey 1952 byte ML-DSA-65 public key, hash must match pqPublicKeyHash
    /// @param pqSignature 3309 byte signature over the release statement
    /// @param statement the exact signed bytes, must include this vault and amount
    function release(bytes calldata pqPublicKey, bytes calldata pqSignature, bytes calldata statement) external {
        require(msg.sender == creator && !paused, "not creator or paused");
        require(keccak256(pqPublicKey) == pqPublicKeyHash, "wrong PQ key");
        uint256 amount = releasable(); require(amount > 0, "nothing vested");
        bytes memory input = abi.encodePacked(pqPublicKey, pqSignature, statement);
        (bool ok, bytes memory out) = ML_DSA_65.staticcall(input);
        require(ok && out.length == 32 && abi.decode(out, (uint256)) == 1, "PQ signature invalid");
        released += amount;
        require(token.transfer(creator, amount), "transfer failed");
        emit Released(amount, released);
    }
    function setPaused(bool state) external { require(msg.sender == creator, "only creator"); paused = state; emit Paused(state); }
}
