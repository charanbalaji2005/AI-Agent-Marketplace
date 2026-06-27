// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Escrow is Ownable, ReentrancyGuard {
    enum OrderStatus { PENDING, COMPLETED, REFUNDED, DISPUTED, EXPIRED }

    struct Order {
        uint256 id;
        address buyer;
        address agentOwner;
        uint256 amount;
        OrderStatus status;
        uint256 createdAt;
        uint256 completedAt;
        uint256 sessionDuration; // in seconds, e.g. 21600 (6 hours)
        uint256 expiryTime;
    }

    uint256 public orderCount;
    uint256 public platformFeePercent = 250; // 2.5%
    mapping(uint256 => Order) public orders;
    mapping(address => uint256[]) public buyerOrders;

    // Fallback payout wallet address
    address public payoutFallback = 0xF2c023Ae2Ba85F881c108DB01979C09277228dA5;

    event OrderCreated(uint256 indexed orderId, address indexed buyer, address indexed agentOwner, uint256 amount);
    event SessionStarted(uint256 indexed orderId, address indexed buyer, address indexed agentOwner, uint256 startTime, uint256 expiryTime);
    event SessionExpired(uint256 indexed orderId);
    event RefundRequested(uint256 indexed orderId, address indexed buyer, string reason);
    event RefundApproved(uint256 indexed orderId, address indexed buyer, uint256 amount);
    event RefundRejected(uint256 indexed orderId);
    event PaymentReleased(uint256 indexed orderId, address indexed agentOwner, uint256 amount);
    event DisputeRaised(uint256 indexed orderId);

    constructor() Ownable(msg.sender) {}

    function setPayoutFallback(address _fallback) external onlyOwner {
        require(_fallback != address(0), "Invalid fallback address");
        payoutFallback = _fallback;
    }

    function createOrder(address _agentOwner, uint256 _durationSeconds) external payable returns (uint256) {
        require(msg.value > 0, "Payment required");
        address targetOwner = _agentOwner;
        if (targetOwner == address(0)) {
            targetOwner = payoutFallback;
        }

        orderCount++;
        uint256 expiry = block.timestamp + _durationSeconds;

        orders[orderCount] = Order({
            id: orderCount,
            buyer: msg.sender,
            agentOwner: targetOwner,
            amount: msg.value,
            status: OrderStatus.PENDING,
            createdAt: block.timestamp,
            completedAt: 0,
            sessionDuration: _durationSeconds,
            expiryTime: expiry
        });

        buyerOrders[msg.sender].push(orderCount);

        emit OrderCreated(orderCount, msg.sender, targetOwner, msg.value);
        emit SessionStarted(orderCount, msg.sender, targetOwner, block.timestamp, expiry);

        return orderCount;
    }

    function releasePayment(uint256 _orderId) external nonReentrant {
        Order storage order = orders[_orderId];
        require(order.buyer == msg.sender || owner() == msg.sender || order.agentOwner == msg.sender, "Not authorized");
        require(order.status == OrderStatus.PENDING || order.status == OrderStatus.DISPUTED, "Order not active");

        order.status = OrderStatus.COMPLETED;
        order.completedAt = block.timestamp;

        uint256 fee = (order.amount * platformFeePercent) / 10000;
        uint256 agentPayment = order.amount - fee;

        payable(order.agentOwner).transfer(agentPayment);
        payable(owner()).transfer(fee);

        emit PaymentReleased(_orderId, order.agentOwner, agentPayment);
    }

    function refundPayment(uint256 _orderId) external nonReentrant {
        Order storage order = orders[_orderId];
        require(owner() == msg.sender, "Only platform can refund");
        require(order.status == OrderStatus.PENDING || order.status == OrderStatus.DISPUTED, "Order not active");

        order.status = OrderStatus.REFUNDED;
        payable(order.buyer).transfer(order.amount);

        emit RefundApproved(_orderId, order.buyer, order.amount);
    }

    function raiseDispute(uint256 _orderId, string calldata _reason) external {
        Order storage order = orders[_orderId];
        require(order.buyer == msg.sender, "Only buyer can dispute");
        require(order.status == OrderStatus.PENDING, "Order not pending");
        
        order.status = OrderStatus.DISPUTED;
        
        emit DisputeRaised(_orderId);
        emit RefundRequested(_orderId, msg.sender, _reason);
    }

    function rejectRefund(uint256 _orderId) external onlyOwner {
        Order storage order = orders[_orderId];
        require(order.status == OrderStatus.DISPUTED, "No active refund dispute");
        order.status = OrderStatus.PENDING;
        emit RefundRejected(_orderId);
    }

    function expireSession(uint256 _orderId) external {
        Order storage order = orders[_orderId];
        require(block.timestamp >= order.expiryTime, "Session not expired yet");
        require(order.status == OrderStatus.PENDING, "Order not active");

        order.status = OrderStatus.EXPIRED;
        emit SessionExpired(_orderId);
    }

    function getOrder(uint256 _orderId) external view returns (Order memory) {
        return orders[_orderId];
    }

    function getBuyerOrders(address _buyer) external view returns (uint256[] memory) {
        return buyerOrders[_buyer];
    }

    function setPlatformFee(uint256 _feePercent) external onlyOwner {
        require(_feePercent <= 1000, "Max 10%");
        platformFeePercent = _feePercent;
    }

    receive() external payable {}
}
