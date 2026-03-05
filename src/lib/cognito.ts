import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  type ISignUpResult,
} from "amazon-cognito-identity-js";

const poolData = {
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID as string,
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID as string,
};

export const userPool = new CognitoUserPool(poolData);

// ---------------------------------------------------------------------------
// Sign Up
// ---------------------------------------------------------------------------
export function signUp(email: string, password: string): Promise<ISignUpResult> {
  return new Promise((resolve, reject) => {
    const attributes = [
      new CognitoUserAttribute({ Name: "email", Value: email }),
    ];

    userPool.signUp(email, password, attributes, [], (err, result) => {
      if (err || !result) return reject(err ?? new Error("Sign-up failed"));
      resolve(result);
    });
  });
}

// ---------------------------------------------------------------------------
// Confirm Sign Up – verify email with the 6-digit code Cognito sends
// ---------------------------------------------------------------------------
export function confirmSignUp(email: string, code: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const cognitoUser = new CognitoUser({ Username: email, Pool: userPool });
    cognitoUser.confirmRegistration(code, true, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
}

// ---------------------------------------------------------------------------
// Sign In – returns the raw Cognito idToken JWT
// ---------------------------------------------------------------------------
export function signIn(email: string, password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });

    const cognitoUser = new CognitoUser({ Username: email, Pool: userPool });

    cognitoUser.authenticateUser(authDetails, {
      onSuccess: (session) => {
        resolve(session.getIdToken().getJwtToken());
      },
      onFailure: reject,
      newPasswordRequired: (_userAttributes, _requiredAttributes) => {
        reject(new Error("A new password is required. Please reset your password."));
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Get current valid token (refreshes session automatically)
// ---------------------------------------------------------------------------
export function getCurrentToken(): Promise<string | null> {
  return new Promise((resolve) => {
    const user = userPool.getCurrentUser();
    if (!user) return resolve(null);

    user.getSession((err: Error | null, session: any) => {
      if (err || !session?.isValid()) return resolve(null);
      resolve(session.getIdToken().getJwtToken() as string);
    });
  });
}

// ---------------------------------------------------------------------------
// Sign Out
// ---------------------------------------------------------------------------
export function signOut(): void {
  userPool.getCurrentUser()?.signOut();
}
