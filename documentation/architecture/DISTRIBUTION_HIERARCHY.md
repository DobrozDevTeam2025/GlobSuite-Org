# GlobSuite - Multi-Level Distribution Hierarchy & Governance

## 1. Distribution Hierarchy Model

GlobSuite enforces an arbitrary-depth, non-circular directed tree structure for product distribution.

```mermaid
flowchart TD
    GS["GlobSuite (Platform Product Owner / Level 0)"]
    
    A["Company A (Master Distributor / Level 1)"]
    G["Company G (Direct Customer / Level 1)"]
    
    B["Company B (Distributor / Level 2)"]
    C["Company C (Distributor / Level 2)"]
    
    D["Company D (Reseller / Level 3)"]
    E["Company E (Customer / Level 3)"]
    F["Company F (Customer / Level 3)"]
    
    GS -->|Distributes All Products & Licenses| A
    GS -->|Direct Sale & Master License| G
    
    A -->|Allocates Products & License Quota| B
    A -->|Allocates Products & License Quota| C
    
    B -->|Allocates Reseller Quota| D
    B -->|Issues End Customer License| E
    
    C -->|Issues End Customer License| F
```

---

## 2. Core Distribution Rules & Invariants

1. **Master Authority**:
   - GlobSuite (`Level 0`) owns all product definitions, cryptographic keys, root licensing authority, and global platform configuration.

2. **Strict Downstream Scoping**:
   - A distributor can ONLY see, manage, and distribute to companies directly or indirectly under its subtree.
   - Company B cannot see Company C's sub-distributors or customers.
   - Company D cannot access Company E's records even though both are under Company B.

3. **Quota & Allocation Boundaries**:
   - When GlobSuite allocates 100 license units of `GlobSuite TMS` to Company A:
     - Company A cannot allocate more than 100 total units across its children (Company B + Company C + Direct).
     - Company B cannot allocate more than its received quota to Company D and E.
   - Attempts to issue or allocate beyond the remaining quota are rejected by backend transactions with `400 Bad Request (Quota Exceeded)`.

4. **Module Subset Inheritance**:
   - A parent can only distribute modules it possesses rights to.
   - If Company A is licensed for TMS modules `[Shipment, Freight]`, it cannot grant `[Fleet]` to Company B.

5. **Cycle Detection & Path Integrity**:
   - The platform maintains a materialized path (e.g. `/1/2/5/`) and executes a DFS/BFS cycle check before any parent-child reassignment.
   - No company can become its own ancestor or descendant.

6. **Depth Enforcement**:
   - Each company type has a configurable `max_downstream_depth`.
   - If GlobSuite sets depth = 2 for Company A, Company A's children cannot recruit resellers who further distribute. Unlimited depth is supported when explicitly authorized.

7. **Direct Customer Bypass**:
   - Direct customers register directly with GlobSuite without an intermediary distributor, maintaining standard tenant isolation.

