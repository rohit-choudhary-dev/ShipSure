import pandas as pd
import joblib
import json
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report

# Load the dataset
df = pd.read_csv("cod_rto_synthetic_10000_corrected.csv")
print("Columns:", list(df.columns))
print("Total orders:", len(df))

# Find the target column
target = None
for col in ["returned", "is_rto", "rto", "is_returned"]:
    if col in df.columns:
        target = col
        break
print("Target column:", target)

# Drop ID, date and name columns
drop_cols = [target]
for col in df.columns:
    if "id" in col.lower() or "date" in col.lower() or "name" in col.lower():
        drop_cols.append(col)

X = df.drop(columns=drop_cols)
y = df[target]

# Convert text columns into numbers (one-hot encoding)
X = pd.get_dummies(X, drop_first=True)
print("Features:", list(X.columns))

# Split into training and testing data
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Train Logistic Regression
log_model = Pipeline([
    ("scaler", StandardScaler()),
    ("model", LogisticRegression(class_weight="balanced", max_iter=1000))
])
log_model.fit(X_train, y_train)
print("\n=== LOGISTIC REGRESSION ===")
print(classification_report(y_test, log_model.predict(X_test)))

# Train Random Forest for comparison
rf_model = RandomForestClassifier(
    n_estimators=200, class_weight="balanced", random_state=42
)
rf_model.fit(X_train, y_train)
print("\n=== RANDOM FOREST ===")
print(classification_report(y_test, rf_model.predict(X_test)))

# Save the Logistic Regression model for the website
joblib.dump(log_model, "model.pkl")

# Save the feature list
with open("features.json", "w") as f:
    json.dump(list(X.columns), f)

print("\nmodel.pkl and features.json created")