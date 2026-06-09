// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Token index: buy a basket share (internal credit). Owner sets NAV per share; buy/sell against pool.
contract ArcIndex {
    address public owner;
    struct Index { string name; string[] components; uint16[] weights; uint256 navPerShare; uint256 totalShares; uint256 reserve; uint256 createdAt; }
    Index[] public indexes;
    mapping(uint256 => mapping(address => uint256)) public shares;
    event IndexCreated(uint256 indexed id, string name);
    event Bought(uint256 indexed id, address buyer, uint256 shares, uint256 cost);
    event Sold(uint256 indexed id, address seller, uint256 shares, uint256 proceeds);
    event NavUpdated(uint256 indexed id, uint256 nav);
    constructor() { owner = msg.sender; }
    function create(string calldata name, string[] calldata components, uint16[] calldata weights, uint256 navPerShare) external {
        require(components.length == weights.length && navPerShare > 0, "Invalid");
        indexes.push(Index(name, components, weights, navPerShare, 0, 0, block.timestamp));
        emit IndexCreated(indexes.length-1, name);
    }
    function setNav(uint256 id, uint256 nav) external { require(msg.sender==owner && nav>0,"no"); indexes[id].navPerShare = nav; emit NavUpdated(id, nav); }
    function buy(uint256 id, uint256 numShares) external payable {
        Index storage ix = indexes[id];
        require(numShares > 0 && msg.value == numShares * ix.navPerShare / 1e18, "Wrong cost");
        shares[id][msg.sender] += numShares; ix.totalShares += numShares; ix.reserve += msg.value;
        emit Bought(id, msg.sender, numShares, msg.value);
    }
    function sell(uint256 id, uint256 numShares) external {
        Index storage ix = indexes[id];
        require(shares[id][msg.sender] >= numShares && numShares > 0, "Insufficient");
        uint256 proceeds = numShares * ix.navPerShare / 1e18;
        require(ix.reserve >= proceeds, "Reserve low");
        shares[id][msg.sender] -= numShares; ix.totalShares -= numShares; ix.reserve -= proceeds;
        (bool ok,) = payable(msg.sender).call{value: proceeds}(""); require(ok,"f");
        emit Sold(id, msg.sender, numShares, proceeds);
    }
    function getIndex(uint256 id) external view returns (Index memory) { return indexes[id]; }
    function sharesOf(uint256 id, address u) external view returns (uint256) { return shares[id][u]; }
    function totalIndexes() external view returns (uint256) { return indexes.length; }
}