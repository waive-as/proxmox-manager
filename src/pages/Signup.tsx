
import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useWhiteLabel } from "@/context/WhiteLabelContext";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ValidationErrors {
  name?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

interface PasswordRequirements {
  minLength: boolean;
  hasUpperCase: boolean;
  hasLowerCase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

const Signup: React.FC = () => {
  const { addUser } = useAuth();
  const { config } = useWhiteLabel();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    name: "",
    confirmPassword: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const getPasswordRequirements = (password: string): PasswordRequirements => {
    return {
      minLength: password.length >= 12,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
    };
  };

  const passwordRequirements = getPasswordRequirements(formData.password);
  const allPasswordRequirementsMet = Object.values(passwordRequirements).every(req => req);

  const errors = useMemo((): ValidationErrors => {
    const errs: ValidationErrors = {};

    if (touched.name && formData.name.length < 2) {
      errs.name = "Name must be at least 2 characters";
    }

    if (touched.username && formData.username.length < 2) {
      errs.username = "Username must be at least 2 characters";
    }

    if (touched.email && !validateEmail(formData.email)) {
      errs.email = "Please enter a valid email address";
    }

    if (touched.confirmPassword && formData.password !== formData.confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }

    return errs;
  }, [formData, touched]);

  const isFormValid = useMemo(() => {
    return (
      formData.name.length >= 2 &&
      formData.username.length >= 2 &&
      validateEmail(formData.email) &&
      allPasswordRequirementsMet &&
      formData.password === formData.confirmPassword
    );
  }, [formData, allPasswordRequirementsMet]);

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, username: true, email: true, password: true, confirmPassword: true });

    if (!isFormValid) {
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const success = await addUser({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        name: formData.name,
        role: 'readonly'
      });

      if (success) {
        toast.success("Account created successfully!");
        navigate("/login");
      } else {
        setErrorMsg("Failed to create account. Please try again.");
      }
    } catch (error) {
      console.error("Signup error:", error);
      setErrorMsg(error instanceof Error ? error.message : "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const RequirementItem = ({ met, text }: { met: boolean; text: string }) => (
    <div className="flex items-center gap-2 text-sm">
      {met ? (
        <CheckCircle2 className="h-4 w-4 text-green-500" />
      ) : (
        <XCircle className="h-4 w-4 text-gray-400" />
      )}
      <span className={met ? "text-green-600 dark:text-green-400" : "text-gray-500"}>{text}</span>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-secondary p-4">
      <div className="text-center mb-8 max-w-md">
        <h1 className="text-4xl font-bold mb-2">{config.companyName}</h1>
        <p className="text-muted-foreground">
          Create an account to manage your Proxmox virtual machines securely
        </p>
      </div>
      <Card className="glass-panel w-full max-w-md animate-fade-in shadow-glass">
        <CardHeader>
          <CardTitle className="text-2xl font-medium">Sign Up</CardTitle>
          <CardDescription>
            Create your account to access the management portal
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {errorMsg && (
              <Alert variant="destructive">
                <AlertDescription>{errorMsg}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                onBlur={() => handleBlur("name")}
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                onBlur={() => handleBlur("username")}
                className={errors.username ? "border-destructive" : ""}
              />
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                onBlur={() => handleBlur("email")}
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                onBlur={() => handleBlur("password")}
              />
            </div>

            {formData.password && (
              <div className="space-y-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <p className="text-sm font-medium">Password Requirements:</p>
                <div className="space-y-2">
                  <RequirementItem
                    met={passwordRequirements.minLength}
                    text="At least 12 characters"
                  />
                  <RequirementItem
                    met={passwordRequirements.hasUpperCase}
                    text="One uppercase letter (A-Z)"
                  />
                  <RequirementItem
                    met={passwordRequirements.hasLowerCase}
                    text="One lowercase letter (a-z)"
                  />
                  <RequirementItem
                    met={passwordRequirements.hasNumber}
                    text="One number (0-9)"
                  />
                  <RequirementItem
                    met={passwordRequirements.hasSpecialChar}
                    text="One special character (!@#$%^&*...)"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                onBlur={() => handleBlur("confirmPassword")}
                className={errors.confirmPassword ? "border-destructive" : ""}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading || !isFormValid}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                "Create Account"
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Button
                type="button"
                variant="link"
                className="p-0 h-auto"
                onClick={() => navigate("/login")}
              >
                Sign in
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Signup;
