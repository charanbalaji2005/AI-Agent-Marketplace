// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
contract AgentRegistry is Ownable {
    uint256 private _agentIds;

    struct Agent {
        uint256 id;
        address owner;
        string name;
        string category;
        uint256 priceInWei;
        string metadataUri;
        bool isActive;
        uint256 createdAt;
    }

    mapping(uint256 => Agent) public agents;
    mapping(address => uint256[]) public ownerAgents;

    event AgentCreated(uint256 indexed agentId, address indexed owner, string name, uint256 price);
    event AgentUpdated(uint256 indexed agentId, uint256 newPrice, bool isActive);
    event AgentDeactivated(uint256 indexed agentId);

    constructor() Ownable(msg.sender) {}

    function createAgent(
        string memory _name,
        string memory _category,
        uint256 _priceInWei,
        string memory _metadataUri
    ) external returns (uint256) {
        _agentIds++;
        uint256 newId = _agentIds;

        agents[newId] = Agent({
            id: newId,
            owner: msg.sender,
            name: _name,
            category: _category,
            priceInWei: _priceInWei,
            metadataUri: _metadataUri,
            isActive: true,
            createdAt: block.timestamp
        });

        ownerAgents[msg.sender].push(newId);

        emit AgentCreated(newId, msg.sender, _name, _priceInWei);
        return newId;
    }

    function updateAgent(
        uint256 _agentId,
        uint256 _newPrice,
        string memory _metadataUri,
        bool _isActive
    ) external {
        require(agents[_agentId].owner == msg.sender, "Not agent owner");
        agents[_agentId].priceInWei = _newPrice;
        agents[_agentId].metadataUri = _metadataUri;
        agents[_agentId].isActive = _isActive;
        emit AgentUpdated(_agentId, _newPrice, _isActive);
    }

    function deactivateAgent(uint256 _agentId) external {
        require(agents[_agentId].owner == msg.sender || owner() == msg.sender, "Not authorized");
        agents[_agentId].isActive = false;
        emit AgentDeactivated(_agentId);
    }

    function getAgent(uint256 _agentId) external view returns (Agent memory) {
        return agents[_agentId];
    }

    function getOwnerAgents(address _owner) external view returns (uint256[] memory) {
        return ownerAgents[_owner];
    }

    function getTotalAgents() external view returns (uint256) {
        return _agentIds;
    }
}
