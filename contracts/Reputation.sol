// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract Reputation is Ownable {
    struct AgentReputation {
        uint256 agentId;
        uint256 totalRatings;
        uint256 ratingSum;
        uint256 completedOrders;
        uint256 totalRevenue;
        uint256 successRate; // scaled by 100 (e.g., 9500 = 95%)
        uint256 lastUpdated;
    }

    mapping(uint256 => AgentReputation) public reputations;
    mapping(uint256 => mapping(address => bool)) public hasRated;

    event ReputationUpdated(uint256 indexed agentId, uint256 newScore, uint256 completedOrders);
    event RatingSubmitted(uint256 indexed agentId, address indexed rater, uint256 rating);

    constructor() Ownable(msg.sender) {}

    function updateRating(
        uint256 _agentId,
        address _rater,
        uint256 _rating,
        uint256 _orderId,
        bool _success
    ) external onlyOwner {
        require(_rating >= 1 && _rating <= 5, "Rating must be 1-5");
        require(!hasRated[_orderId][_rater], "Already rated this order");

        hasRated[_orderId][_rater] = true;

        AgentReputation storage rep = reputations[_agentId];
        rep.agentId = _agentId;
        rep.totalRatings++;
        rep.ratingSum += _rating;
        rep.completedOrders++;

        if (_success) {
            uint256 totalOrders = rep.completedOrders;
            rep.successRate = (rep.successRate * (totalOrders - 1) + 10000) / totalOrders;
        }

        rep.lastUpdated = block.timestamp;

        emit ReputationUpdated(_agentId, calculateReputation(_agentId), rep.completedOrders);
        emit RatingSubmitted(_agentId, _rater, _rating);
    }

    function calculateReputation(uint256 _agentId) public view returns (uint256) {
        AgentReputation storage rep = reputations[_agentId];
        if (rep.totalRatings == 0) return 0;

        uint256 avgRating = (rep.ratingSum * 100) / rep.totalRatings;
        uint256 orderScore = rep.completedOrders > 100 ? 100 : rep.completedOrders;
        uint256 successScore = rep.successRate / 100;

        return (avgRating * 50 + orderScore * 25 + successScore * 25) / 100;
    }

    function getReputation(uint256 _agentId) external view returns (AgentReputation memory) {
        return reputations[_agentId];
    }

    function getAverageRating(uint256 _agentId) external view returns (uint256) {
        AgentReputation storage rep = reputations[_agentId];
        if (rep.totalRatings == 0) return 0;
        return (rep.ratingSum * 10) / rep.totalRatings;
    }
}
