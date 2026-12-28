import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

# 1. Data kholo
df = pd.read_csv("rto_orders.csv")
X = df.drop(columns="returned")
y = df["returned"]

# 2. 4000 sikhane ke liye, 1000 test ke liye
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 3. Random Forest wala Model - 100 Teachers wala
model = RandomForestClassifier(n_estimators=100, class_weight="balanced", random_state=42)

# 4. Padhai karwao
model.fit(X_train, y_train)

# 5. Result Card
print("=== RANDOM FOREST RESULT ===")
print(classification_report(y_test, model.predict(X_test)))

# 6. Alag naam se Save karo, taaki purana wala na mite
joblib.dump(model, "rto_model_rf.joblib")
print("Saved as rto_model_rf.joblib")