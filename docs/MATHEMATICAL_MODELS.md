# Mathematical Models

## 1. Dual-State Axis Tracking

For each of the 10 core axes $i \in \{1, \dots, 10\}$, OpenAxes maintains:
- Position $P_i \in [-100, +100]$, initialized to $0$.
- Epistemic Doubt $D_i \in [0, 100]$, initialized to $100$.

### Position Update
Given response magnitude $r \in [-1, +1]$, node impact $\Delta v_i$, and tier depth weight $w_{\text{depth}} \in \{1.0, 1.15, 1.30\}$:

$$P_i \leftarrow \text{clamp}(P_i + r \cdot \Delta v_i \cdot w_{\text{depth}}, -100, 100)$$

### Epistemic Doubt Decay & Surge
With decay rate $\lambda_{\text{decay}} = 0.22$ scaled by the node's `doubt_modifier`, and contradiction penalty $\psi_{\text{contradiction}} = 12.0$:

$$D_i \leftarrow \text{clamp}\left(D_i \cdot (1 - \lambda_{\text{eff}} \cdot |r|) + \psi_{\text{contradiction}} \cdot |\text{sign}(r \cdot \Delta v_i) - \text{sign}(\bar{P}_i)|,\; 0,\; 100\right)$$

The contradiction term is evaluated only when $\bar{P}_i \neq 0$ and $r \neq 0$.

## 2. Tree-to-Compass Linear Projection

For 2D orthogonal visualization from $V \in \mathbb{R}^{10}$:

$$X_{\text{proj}} = \sum_{i=1}^{10} w_{x,i} V_i, \qquad Y_{\text{proj}} = \sum_{i=1}^{10} w_{y,i} V_i$$

subject to $\sum_{i=1}^{10} |w_{x,i}| = 1$ and $\sum_{i=1}^{10} |w_{y,i}| = 1$.

## 3. Doubt-Penalized Anchor Proximity

$$\text{Distance}(V, \text{Anchor}_k) = \sqrt{\sum_{i \in S_k} \hat{w}_i (V_i - \text{Anchor}_{k,i})^2} \cdot \left(1 + \frac{\bar{D}}{100}\right)$$

where $S_k$ is the set of axes specified by $\text{Anchor}_k$, $\sum_{i \in S_k} \hat{w}_i = 1$, and $\bar{D}$ is the mean doubt across all 10 axes.
