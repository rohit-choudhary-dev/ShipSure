import joblib
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load the trained model
model = joblib.load(os.path.join(BASE_DIR, "model.pkl"))

# Load the feature list used during training
with open(os.path.join(BASE_DIR, "features.json")) as f:
    FEATURES = json.load(f)

def predict_risk(order):
    past_orders = order.get("customer_order_count", 0)
    past_rto = order.get("previous_rto_count", 0)
    rto_rate = past_rto / past_orders if past_orders > 0 else 0

    # Start with all features set to 0
    row = {col: 0 for col in FEATURES}
    row["order_value"] = order.get("order_value", 0)
    row["customer_order_count"] = past_orders
    row["previous_rto_count"] = past_rto
    row["customer_rto_rate"] = rto_rate
    row["address_quality"] = order.get("address_quality", 1)
    row["discount_percentage"] = order.get("discount_percentage", 0)
    row["is_festive"] = order.get("is_festive", 0)
    row["delivery_days_est"] = order.get("delivery_days_est", 4)

    # COD stays 0, Prepaid becomes 1
    if order.get("payment_mode") == "Prepaid":
        row["payment_mode_Prepaid"] = 1

    # Set the product category column
    category_col = "product_category_" + str(order.get("product_category", ""))
    if category_col in row:
        row[category_col] = 1

    # Set the pincode tier column
    tier_col = "pincode_tier_" + str(order.get("pincode_tier", ""))
    if tier_col in row:
        row[tier_col] = 1

    # Predict the RTO probability
    X = [[row[col] for col in FEATURES]]
    risk = float(model.predict_proba(X)[0][1])

    # Build the list of risk reasons
    reasons = []
    if order.get("payment_mode") == "COD":
        reasons.append("Cash on Delivery order")
    if past_orders == 0:
        reasons.append("New customer, no order history")
    if past_rto > 0:
        reasons.append("Customer has previous RTO orders")
    if order.get("address_quality", 1) == 0:
        reasons.append("Incomplete delivery address")
    if order.get("pincode_tier") == "Tier 3":
        reasons.append("Tier 3 pincode with high RTO rate")

    # Decide the risk level and suggested action
    if risk >= 0.7:
        level, action = "HIGH", "ASK_PREPAID"
    elif risk >= 0.4:
        level, action = "MEDIUM", "VERIFY"
    else:
        level, action = "LOW", "CONFIRM"

    return {
        "risk_score": round(risk, 2),
        "risk_level": level,
        "action": action,
        "reasons": reasons,
    }

def predict(order):
    """Called by the Django views when an order is created or updated."""
    # Decide the pincode tier from its past return rate
    rate = float(getattr(order, "pincode_return_rate", 0) or 0)
    if rate >= 25:
        tier = "Tier 3"
    elif rate >= 15:
        tier = "Tier 2"
    else:
        tier = "Tier 1"

    data = {
        "order_value": float(order.order_amount or 0),
        "payment_mode": "COD" if order.payment_method == "COD" else "Prepaid",
        "product_category": order.product_category or "",
        "pincode_tier": tier,
        "address_quality": 1 if order.address_complete else 0,
        "customer_order_count": order.past_orders or 0,
        "previous_rto_count": order.past_returns or 0,
        "discount_percentage": float(order.discount_percent or 0),
        "is_festive": 0,
        "delivery_days_est": 4,
    }

    result = predict_risk(data)

    # Save the result back on the order
    order.risk_score = result["risk_score"]
    order.risk_level = result["risk_level"]
    order.action = result["action"]
    order.reasons = result["reasons"]

    order.save(update_fields=["risk_score", "risk_level", "action", "reasons"])
    return result

if __name__ == "__main__":
    # Sample order for testing
    test_order = {
        "order_value": 999,
        "payment_mode": "COD",
        "product_category": "Fashion",
        "pincode_tier": "Tier 3",
        "address_quality": 0,
        "customer_order_count": 0,
        "previous_rto_count": 0,
        "discount_percentage": 20,
        "is_festive": 0,
        "delivery_days_est": 6,
    }
    print(predict_risk(test_order))